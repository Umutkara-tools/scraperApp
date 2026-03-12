from flask import Flask, render_template, request, jsonify
import cloudscraper
from parsel import Selector

app = Flask(__name__)
scraper = cloudscraper.create_scraper(browser={'browser': 'chrome','platform': 'android','desktop': False})

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/scrape', methods=['POST'])
def scrape():
    data = request.get_json()
    # Temel ve yeni eklenen seçicileri alıyoruz
    url = data.get('url')
    m_sel = data.get('main_sel')
    t_sel = data.get('title_sel')
    i_sel = data.get('img_sel')
    r_sel = data.get('rating_sel')
    l_sel = data.get('lang_sel')

    try:
        resp = scraper.get(url, timeout=15)
        sel = Selector(text=resp.text)
        if not m_sel: return jsonify({"info": "URL okundu, liste seçicisi bekleniyor."})
        
        items = sel.css(m_sel)
        results = []
        raw_html_list = []

        for item in items:
            row = {}
            raw_content = item.get()[:5000].strip()
            raw_html_list.append(raw_content)
            
            # Başlık
            if t_sel: row["title"] = (item.css(t_sel).get() or "Bulunamadı").strip()
            
            # IMDb Puanı (Eğer varsa)
            if r_sel:
                val = item.css(r_sel).get()
                row["rating"] = val.strip() if val else None
            
            # Dil Bilgisi (Eğer varsa)
            if l_sel:
                val = item.css(l_sel).get()
                row["lang"] = val.strip() if val else None

            # Resim/Poster
            if i_sel:
                img = item.css(i_sel).get()
                if not img and "data-src" in i_sel: 
                    img = item.css(i_sel.replace("data-src", "src")).get()
                row["poster"] = img or "Bulunamadı"
                
            results.append(row)

        return jsonify({
            "count": len(results),
            "results": results,
            "debug_html": raw_html_list
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=4444, debug=True)

