// 1. تعريف الأيقونات (تأكد من وجود tunnel.png و train.png في مجلد img)
const tunnelIcon = L.icon({
    iconUrl: 'img/logo.jpeg',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
});

const trainIcon = L.icon({
    iconUrl: 'img/logo.jpeg', // تأكد من وضع صورة القطار باسم train.png في مجلد img
    iconSize: [32, 32],
    iconAnchor: [16, 32]
});

// 2. تعريف الطبقات
let roadLayer;
const tunnelMarker = L.marker([31.21276, 29.97315], { icon: tunnelIcon }).bindPopup("هنا يوجد نفق");
const trainMarker = L.marker([31.20659, 29.97470], { icon: trainIcon }).bindPopup("هنا توجد سكة حديد");

// تحميل الطريق
loadLayer('data/roads_seniro_ToJSON.geojson', { 
    color: '#ff3300', 
    weight: 5, 
    opacity: 0.8
}).then(l => {
    if (l) roadLayer = l;
});

// 3. التحكم في زر الطريق (المسار + النفق + سكة الحديد معاً)
document.getElementById('toggle-road')?.addEventListener('click', () => {
    if (roadLayer) {
        if (map.hasLayer(roadLayer)) {
            // إخفاء الطريق والأيقونات
            map.removeLayer(roadLayer);
            map.removeLayer(tunnelMarker);
            map.removeLayer(trainMarker);
        } else {
            // إظهار الطريق والأيقونات
            roadLayer.addTo(map);
            tunnelMarker.addTo(map);
            trainMarker.addTo(map);
        }
    }
});