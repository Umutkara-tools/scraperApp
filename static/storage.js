// Inputları hafızaya kaydetme ve geri yükleme mantığı
const StorageManager = {
    // Kaydedilecek input ID'leri
    fields: ['url', 'main_sel', 'title_sel', 'img_sel', 'rating_sel', 'lang_sel'],

    // Sayfa yüklendiğinde çalışacak fonksiyon
    init() {
        this.loadFields();
        this.listenChanges();
    },

    // Hafızadaki verileri inputlara doldur
    loadFields() {
        this.fields.forEach(id => {
            const savedValue = localStorage.getItem(`scraper_${id}`);
            const element = document.getElementById(id);
            if (savedValue && element) {
                element.value = savedValue;
            }
        });
    },

    // Inputlarda değişiklik oldukça hafızaya yaz
    listenChanges() {
        this.fields.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('input', (e) => {
                    localStorage.setItem(`scraper_${id}`, e.target.value);
                });
            }
        });
    }
};

// Sayfa hazır olduğunda başlat
document.addEventListener('DOMContentLoaded', () => {
    StorageManager.init();
});

