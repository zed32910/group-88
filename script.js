// 1. تعريف الخريطة الأساسية
const map = L.map('map').setView([31.2, 29.9], 12);

const layers = {
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { attribution: '&copy; CartoDB' }),
    light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}')
};
layers.dark.addTo(map);

function changeMap(type) {
    Object.values(layers).forEach(l => map.removeLayer(l));
    layers[type].addTo(map);
}

// 2. تعريف متغيرات الطبقات
let shyakhaLayer, sour1Layer, sour2Layer, suggestedPlacesLayer, top3Layer, universityLayer, servicesLayer;

// --- تحميل الطبقات الأساسية ---
fetch('data/hagger.tiff_ToJSON.geojson').then(res => res.json()).then(data => { 
    shyakhaLayer = L.geoJSON(data, { style: { color: 'cyan', fillOpacity: 0, weight: 2 }, onEachFeature: (f, l) => { if (f.properties && f.properties.name) l.bindTooltip(f.properties.name, {permanent: true, direction: "center"}); } }); 
});
fetch('data/sour1_ToJSON.geojson').then(res => res.json()).then(data => { sour1Layer = L.geoJSON(data, { style: { color: '#ffcc00', weight: 3, fillOpacity: 0 } }); });
fetch('data/sour2_ToJSON.geojson').then(res => res.json()).then(data => { sour2Layer = L.geoJSON(data, { style: { color: '#ffcc00', weight: 3, fillOpacity: 0, dashArray: '10, 10' } }); });
fetch('data/أفضل الاماكن الامقترحة.geojson').then(res => res.json()).then(data => { suggestedPlacesLayer = L.geoJSON(data, { pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 8, fillColor: "#ff00ff", color: "#fff", weight: 2, fillOpacity: 0.8 }), onEachFeature: (f, l) => { if (f.properties && f.properties.name) l.bindPopup("المكان المقترح: " + f.properties.name); } }); });
fetch('data/أكبر 3 من حيث المساحة .geojson').then(res => res.json()).then(data => { const sorted = data.features.sort((a, b) => b.properties.area - a.properties.area).slice(0, 3); top3Layer = L.geoJSON({ type: "FeatureCollection", features: sorted }, { style: { color: '#00ff00', weight: 4, fillOpacity: 0.2 }, onEachFeature: (f, l) => l.bindPopup("مساحة: " + f.properties.name) }); });
fetch('data/Uni_Point_ToJSON.geojson').then(res => res.json()).then(data => { universityLayer = L.geoJSON(data, { pointToLayer: (f, ll) => L.marker(ll).bindPopup("<b>الجامعة الأهلية</b>") }); });

// --- تحميل وتلوين الخدمات (الأهم) ---
fetch('data/All_Services.geojson.json').then(res => res.json()).then(data => {
    // تعريف الألوان حسب النوع الموجود في ملفك
    const colors = { 'Restaurants': '#ff4757', 'Cafes': '#ffa502', 'Pharmacies': '#2ed573', 'Libraries': '#1e90ff' };
    
    servicesLayer = L.geoJSON(data, {
        pointToLayer: (feature, latlng) => {
            return L.circleMarker(latlng, {
                radius: 7,
                fillColor: colors[feature.properties.Type] || '#747d8c',
                color: "#fff", weight: 1, fillOpacity: 0.9
            }).bindPopup(`<b>${feature.properties.Name}</b><br>النوع: ${feature.properties.Type}`);
        }
    });
});

// دالة التحكم في الخدمات (إظهار/إخفاء النوع المختار فقط)
function toggleServiceLayer(type) {
    if (!servicesLayer) return;
    servicesLayer.eachLayer(layer => {
        if (layer.feature.properties.Type === type) {
            map.hasLayer(layer) ? map.removeLayer(layer) : layer.addTo(map);
        }
    });
}

// 3. ربط أزرار الخدمات
document.getElementById('toggle-restaurants').addEventListener('click', () => toggleServiceLayer('Restaurants'));
document.getElementById('toggle-cafes').addEventListener('click', () => toggleServiceLayer('Cafes'));
document.getElementById('toggle-pharmacies').addEventListener('click', () => toggleServiceLayer('Pharmacies'));
document.getElementById('toggle-libraries').addEventListener('click', () => toggleServiceLayer('Libraries'));

// 4. ربط الأزرار الأخرى
document.getElementById('toggle-university').addEventListener('click', () => { map.hasLayer(universityLayer) ? map.removeLayer(universityLayer) : universityLayer.addTo(map); });
document.getElementById('toggle-top3').addEventListener('click', () => { map.hasLayer(top3Layer) ? map.removeLayer(top3Layer) : top3Layer.addTo(map); });
document.getElementById('toggle-shyakha').addEventListener('click', () => { map.hasLayer(shyakhaLayer) ? map.removeLayer(shyakhaLayer) : shyakhaLayer.addTo(map); });
document.getElementById('toggle-sour1').addEventListener('click', () => { map.hasLayer(sour1Layer) ? map.removeLayer(sour1Layer) : sour1Layer.addTo(map); });
document.getElementById('toggle-sour2').addEventListener('click', () => { map.hasLayer(sour2Layer) ? map.removeLayer(sour2Layer) : sour2Layer.addTo(map); });
document.getElementById('toggle-suggested').addEventListener('click', () => { map.hasLayer(suggestedPlacesLayer) ? map.removeLayer(suggestedPlacesLayer) : suggestedPlacesLayer.addTo(map); });


// --- دالة التحليل الذكي والرسم المتعدد ---
let allConnectionLines = L.layerGroup(); // مجموعة لتخزين خطوط الربط

function analyzeBestService(targetFeature) {
    if (!servicesLayer) { alert("يرجى انتظار تحميل بيانات الخدمات أولاً"); return; }
    
    // مسح أي خطوط قديمة
    allConnectionLines.clearLayers();
    map.addLayer(allConnectionLines);

    const coords = targetFeature.geometry.coordinates; // [lng, lat]
    const targetLatLng = L.latLng(coords[1], coords[0]);
    const types = ['Restaurants', 'Cafes', 'Pharmacies', 'Libraries'];
    
    let analysisResults = [];
    const listDiv = document.getElementById('closest-services-list');
    listDiv.innerHTML = '<h3>تحليل المنطقة:</h3>';

    types.forEach(type => {
        let closest = null;
        let minDistance = Infinity;

        servicesLayer.eachLayer(layer => {
            if (layer.feature.properties.Type === type) {
                const dist = getDistance(targetLatLng.lat, targetLatLng.lng, layer.getLatLng().lat, layer.getLatLng().lng);
                if (dist < minDistance) {
                    minDistance = dist;
                    closest = layer;
                }
            }
        });

        if (closest) {
            analysisResults.push({ type, distance: minDistance, name: closest.feature.properties.Name });
            
            // رسم خط الربط لكل نوع خدمة
            const poly = L.polyline([targetLatLng, closest.getLatLng()], {
                color: (type === 'Restaurants' ? '#ff4757' : type === 'Cafes' ? '#ffa502' : type === 'Pharmacies' ? '#2ed573' : '#1e90ff'),
                weight: 3,
                dashArray: '5, 5'
            }).addTo(allConnectionLines);
            
            listDiv.innerHTML += `<p>أقرب ${type}: <b>${minDistance.toFixed(2)} كم</b></p>`;
        }
    });

    // تحديد الخدمة الأفضل (الأبعد عن المنطقة = المنطقة في حاجة ماسة لها)
    if (analysisResults.length > 0) {
        const bestService = analysisResults.reduce((prev, current) => (prev.distance > current.distance) ? prev : current);
        
        listDiv.innerHTML += `
            <div style="background:#2ecc71; color: white; padding:10px; margin-top:10px; border-radius:5px;">
                <strong>الاقتراح:</strong> أفضل خدمة يجب إضافتها هنا هي <b>${bestService.type}</b> (أبعد نقطة حالياً: ${bestService.distance.toFixed(2)} كم).
            </div>`;
    }
}