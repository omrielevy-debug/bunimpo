import MapLibre
import SwiftUI

/// The map: the website's style (3D buildings, turquoise), projects coloured by kind and shaded by stage,
/// distance rings around the searched address, and the address's own building in turquoise.
struct MapView: UIViewRepresentable {
    @ObservedObject var store: Store

    func makeCoordinator() -> Coordinator { Coordinator(store: store) }

    func makeUIView(context: Context) -> MLNMapView {
        let map = MLNMapView(frame: .zero, styleURL: Remote.url("data/style-ios.json"))
        map.delegate = context.coordinator
        map.logoView.isHidden = true
        map.attributionButtonPosition = .topRight
        map.attributionButtonMargins = CGPoint(x: 12, y: 150)   // below the search bar, never under the card
        map.compassView.isHidden = true
        map.maximumPitch = 70
        map.setCenter(CLLocationCoordinate2D(latitude: 32.0780, longitude: 34.7810), zoomLevel: 12.6, animated: false)
        let tap = UITapGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.tapped(_:)))
        for g in map.gestureRecognizers ?? [] where g is UITapGestureRecognizer { tap.require(toFail: g) }
        map.addGestureRecognizer(tap)
        context.coordinator.map = map
        return map
    }

    func updateUIView(_ map: MLNMapView, context: Context) {
        context.coordinator.sync()
    }

    @MainActor
    final class Coordinator: NSObject, MLNMapViewDelegate {
        let store: Store
        weak var map: MLNMapView?
        private var styleReady = false
        private var shownFeats = 0
        private var shownHome: Home?

        init(store: Store) { self.store = store }

        nonisolated func mapView(_ mapView: MLNMapView, didFinishLoading style: MLNStyle) {
            MainActor.assumeIsolated {
                styleReady = true
                addLayers(style)
                shownFeats = 0; shownHome = nil
                sync()
            }
        }

        // MARK: layers (same rules as the website's map)

        private func expr(_ json: Any) -> NSExpression { NSExpression(mglJSONObject: json) }

        private func addLayers(_ style: MLNStyle) {
            let empty = MLNShapeCollectionFeature(shapes: [])
            let rings = MLNShapeSource(identifier: "rings", shape: empty)
            let proj = MLNShapeSource(identifier: "proj", shape: empty)
            let homeSrc = MLNShapeSource(identifier: "home", shape: empty)
            let homeBld = MLNShapeSource(identifier: "homebld", shape: empty)
            [rings, proj, homeSrc, homeBld].forEach { style.addSource($0) }

            let hb = MLNFillExtrusionStyleLayer(identifier: "homebld", source: homeBld)
            hb.fillExtrusionColor = NSExpression(forConstantValue: UIColor(Color(hex: Pal.teal)))
            hb.fillExtrusionHeight = expr(["get", "h"])
            hb.fillExtrusionBase = expr(["get", "b"])
            hb.fillExtrusionOpacity = NSExpression(forConstantValue: 0.95)
            style.addLayer(hb)

            let rl = MLNLineStyleLayer(identifier: "rings", source: rings)
            rl.lineColor = expr(["get", "col"])
            rl.lineWidth = expr(["match", ["get", "r"], 50, 3, 150, 2.5, 2])
            rl.lineDashPattern = NSExpression(forConstantValue: [3, 2])
            style.addLayer(rl)

            // stage by strength: request = empty ring, permit = light, building = full
            let col: [Any] = ["match", ["get", "ty"], "pinui", Pal.pinui, "neu", Pal.neu, Pal.tama]
            let line: [Any] = ["match", ["get", "ty"], "pinui", Pal.pinui, "neu", Pal.neu, Pal.tamaD]
            let pt = MLNCircleStyleLayer(identifier: "pt", source: proj)
            pt.circleColor = expr(["case", ["==", ["get", "lv"], 0], "#ffffff", col])
            pt.circleOpacity = expr(["case", ["==", ["get", "lv"], 1], 0.55, 1])
            pt.circleRadius = expr(["interpolate", ["linear"], ["zoom"], 12, 3.5, 16, 7, 18, 9])
            pt.circleStrokeWidth = expr(["case", ["==", ["get", "lv"], 0], 2.2, 1.8])
            pt.circleStrokeColor = expr(["case", ["==", ["get", "lv"], 0], line, "#ffffff"])
            style.addLayer(pt)

            // the distance from home, only up to 2.5 km
            let lbl = MLNSymbolStyleLayer(identifier: "pt-lbl", source: proj)
            lbl.minimumZoomLevel = 15.5
            lbl.text = expr(["get", "dl"])
            lbl.textFontNames = NSExpression(forConstantValue: ["Noto Sans Bold"])
            lbl.textFontSize = NSExpression(forConstantValue: 11)
            lbl.textColor = NSExpression(forConstantValue: UIColor(Color(hex: Pal.ink)))
            lbl.textHaloColor = NSExpression(forConstantValue: UIColor.white)
            lbl.textHaloWidth = NSExpression(forConstantValue: 2)
            lbl.textOffset = NSExpression(forConstantValue: NSValue(cgVector: CGVector(dx: 0, dy: -1.5)))
            lbl.textAllowsOverlap = NSExpression(forConstantValue: false)
            style.addLayer(lbl)

            let halo = MLNCircleStyleLayer(identifier: "home-halo", source: homeSrc)
            halo.circleColor = NSExpression(forConstantValue: UIColor(Color(hex: Pal.teal)))
            halo.circleOpacity = NSExpression(forConstantValue: 0.18)
            halo.circleRadius = NSExpression(forConstantValue: 18)
            style.addLayer(halo)
            let hm = MLNCircleStyleLayer(identifier: "home", source: homeSrc)
            hm.circleColor = NSExpression(forConstantValue: UIColor(Color(hex: Pal.teal)))
            hm.circleRadius = NSExpression(forConstantValue: 8)
            hm.circleStrokeColor = NSExpression(forConstantValue: UIColor.white)
            hm.circleStrokeWidth = NSExpression(forConstantValue: 3)
            style.addLayer(hm)
        }

        // MARK: keep the map in step with the app

        func sync() {
            guard styleReady, let map, let style = map.style else { return }
            let feats = store.data?.feats ?? []
            if feats.count != shownFeats || store.home != shownHome, let src = style.source(withIdentifier: "proj") as? MLNShapeSource {
                let h = store.home
                src.shape = MLNShapeCollectionFeature(shapes: feats.enumerated().filter { $0.element.kind != "plan" }.map { i, f in
                    let p = MLNPointFeature()
                    p.coordinate = CLLocationCoordinate2D(latitude: f.c[1], longitude: f.c[0])
                    let d = h.map { Geo.dist($0.coord, f.coord) }
                    p.attributes = ["i": i, "ty": f.ty, "lv": f.lv, "dl": d.map { $0 <= 2500 ? Geo.fmtM($0) : "" } ?? ""]
                    return p
                })
                shownFeats = feats.count
            }
            if store.home != shownHome { showHome(map, style) }
        }

        private func showHome(_ map: MLNMapView, _ style: MLNStyle) {
            shownHome = store.home
            guard let h = store.home else { return }
            let c = CLLocationCoordinate2D(latitude: h.lat, longitude: h.lon)
            let pt = MLNPointFeature(); pt.coordinate = c
            (style.source(withIdentifier: "home") as? MLNShapeSource)?.shape = pt
            let col = store.ringColor
            let rings: [MLNPolylineFeature] = [300.0, 150, 50].map { r in
                var cs = Geo.circle(h.coord, r).map { CLLocationCoordinate2D(latitude: $0.1, longitude: $0.0) }
                let f = MLNPolylineFeature(coordinates: &cs, count: UInt(cs.count))
                f.attributes = ["r": Int(r), "col": col]
                return f
            }
            (style.source(withIdentifier: "rings") as? MLNShapeSource)?.shape = MLNShapeCollectionFeature(shapes: rings)
            (style.source(withIdentifier: "homebld") as? MLNShapeSource)?.shape = MLNShapeCollectionFeature(shapes: [])
            let cam = MLNMapCamera(lookingAtCenter: c, acrossDistance: 520, pitch: 60, heading: 0)
            map.fly(to: cam, withDuration: 1.8, peakAltitude: 3000) { [weak self] in self?.highlightHomeBuilding() }
        }

        /// the searched address's own building, in turquoise
        private func highlightHomeBuilding() {
            guard let map, let h = store.home, let style = map.style else { return }
            let c = CLLocationCoordinate2D(latitude: h.lat, longitude: h.lon)
            let p = map.convert(c, toPointTo: map)
            let feats = map.visibleFeatures(in: CGRect(x: p.x - 40, y: p.y - 40, width: 80, height: 80), styleLayerIdentifiers: ["bld"])
            let polys = feats.compactMap { $0 as? MLNPolygonFeature }
            guard let hit = polys.first(where: { $0.contains(c) }) ?? polys.min(by: { Geo.dist(h.coord, ($0.coordinate.longitude, $0.coordinate.latitude)) < Geo.dist(h.coord, ($1.coordinate.longitude, $1.coordinate.latitude)) }) else { return }
            let height = (hit.attribute(forKey: "render_height") as? NSNumber)?.doubleValue ?? 12
            let base = (hit.attribute(forKey: "render_min_height") as? NSNumber)?.doubleValue ?? 0
            let f = MLNPolygonFeature(coordinates: hit.coordinates, count: hit.pointCount, interiorPolygons: hit.interiorPolygons)
            f.attributes = ["h": height + 0.3, "b": base]
            (style.source(withIdentifier: "homebld") as? MLNShapeSource)?.shape = f
        }

        // MARK: tap a project → its card

        @objc func tapped(_ g: UITapGestureRecognizer) {
            guard let map else { return }
            let p = g.location(in: map)
            let hits = map.visibleFeatures(in: CGRect(x: p.x - 16, y: p.y - 16, width: 32, height: 32), styleLayerIdentifiers: ["pt", "pt-lbl"])
            let best = hits.min { a, b in
                let pa = map.convert(a.coordinate, toPointTo: map), pb = map.convert(b.coordinate, toPointTo: map)
                return hypot(pa.x - p.x, pa.y - p.y) < hypot(pb.x - p.x, pb.y - p.y)
            }
            guard let i = (best?.attribute(forKey: "i") as? NSNumber)?.intValue, let f = store.data?.feats[safe: i] else { return }
            store.open(f)
        }
    }
}

private extension MLNPolygonFeature {
    /// is the point inside this building's outline
    func contains(_ c: CLLocationCoordinate2D) -> Bool {
        let n = Int(pointCount)
        guard n > 2 else { return false }
        let pts = UnsafeBufferPointer(start: coordinates, count: n)
        var inside = false
        var j = n - 1
        for i in 0..<n {
            let a = pts[i], b = pts[j]
            if (a.latitude > c.latitude) != (b.latitude > c.latitude),
               c.longitude < (b.longitude - a.longitude) * (c.latitude - a.latitude) / (b.latitude - a.latitude) + a.longitude {
                inside.toggle()
            }
            j = i
        }
        return inside
    }
}
