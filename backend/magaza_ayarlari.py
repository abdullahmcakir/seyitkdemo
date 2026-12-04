"""
magaza-ayarlari.json ve sayfalar.json dosyalarını Saleor'a uygular (seed.py çağırır).

Kurallar:
  - Tekrar çalıştırmak güvenlidir.
  - Boş ("" / null) değerler atlanır; doldurulunca bir sonraki çalıştırmada uygulanır.
  - Dashboard'dan elle yapılmış içerik değişiklikleri (sayfa metinleri, koleksiyon ürünleri,
    kupon ayarları, kategori açıklamaları) EZİLMEZ; bunlar yalnızca yoksa oluşturulur.
"""

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
AYAR = ROOT / "magaza-ayarlari.json"
SAYFALAR = ROOT / "sayfalar.json"

CATEGORY_BLURBS = {
    "sut": "Her sabah sağılan, aynı gün şişelenen.",
    "yogurt-ayran": "Ev mayası, bol kaymak, ekşi tadında.",
    "peynir": "Taze beyazdan dinlenmiş kaşara.",
    "tereyagi-kaymak": "Yayıkta çalkalanan, kat kat kaymak.",
    "kahvalti-setleri": "Tek kutuda eksiksiz bir sofra.",
}


def editorjs_blocks(blocks: list[dict]) -> str:
    out = []
    for b in blocks:
        if "h" in b:
            out.append({"type": "header", "data": {"text": b["h"], "level": 2}})
        elif "ul" in b:
            out.append({"type": "list", "data": {"style": "unordered", "items": b["ul"]}})
        else:
            out.append({"type": "paragraph", "data": {"text": b.get("p", "")}})
    return json.dumps({"time": 0, "blocks": out, "version": "2.24.3"}, ensure_ascii=False)


def _filled(d: dict, keys) -> bool:
    return all(str(d.get(k) or "").strip() for k in keys)


def uygula(s, channel_id: str, cat_ids: dict, product_type_id: str) -> None:
    cfg = json.loads(AYAR.read_text(encoding="utf-8"))
    print("\n— Mağaza ayarları —")

    # --- Güvenlik: kullanılmayan varsayılan kanal ve test ödeme eklentisi ---
    g = cfg.get("guvenlik", {})
    if g.get("kullanilmayanVarsayilanKanaliSil"):
        dc = s.q('query{channel(slug:"default-channel"){id}}')["channel"]
        if dc:
            n = s.q("query($c:[ID!]){orders(first:1,filter:{channels:$c}){totalCount}}", {"c": [dc["id"]]})["orders"]["totalCount"]
            if n == 0:
                s.m("mutation($id:ID!){channelDelete(id:$id){errors{field message}}}", {"id": dc["id"]}, "channelDelete")
                print("  ✓ Kullanılmayan 'Default Channel' (USD) silindi")
            else:
                print(f"  · 'Default Channel' silinmedi: {n} siparişi var")
    if g.get("testOdemeEklentisiniKapat"):
        plug = s.q('query{plugin(id:"mirumee.payments.dummy"){channelConfigurations{active channel{id slug}}}}')["plugin"]
        for c in (plug or {}).get("channelConfigurations") or []:
            if c["active"]:
                s.m(
                    'mutation($c:ID){pluginUpdate(id:"mirumee.payments.dummy",channelId:$c,input:{active:false}){errors{field message}}}',
                    {"c": c["channel"]["id"]},
                    "pluginUpdate",
                )
                print(f"  ✓ Test ödeme eklentisi (Dummy) kapatıldı: {c['channel']['slug']}")

    # --- Mağaza adı, sepet ve e-posta ayarları ---
    if cfg.get("magazaAdi"):
        s.m("mutation($n:String){shopDomainUpdate(input:{name:$n}){errors{field message}}}", {"n": cfg["magazaAdi"]}, "shopDomainUpdate")
    sp = cfg.get("sepet", {})
    em = cfg.get("eposta", {})
    settings = {
        "reserveStockDurationAnonymousUser": sp.get("stokRezervasyonDakika"),
        "reserveStockDurationAuthenticatedUser": sp.get("stokRezervasyonDakika"),
        "limitQuantityPerCheckout": sp.get("urunBasinaAzamiAdet"),
        "defaultMailSenderName": em.get("gonderenAdi") or None,
        "defaultMailSenderAddress": em.get("gonderenAdres") or None,
    }
    settings = {k: v for k, v in settings.items() if v not in (None, "")}
    if settings:
        s.m("mutation($i:ShopSettingsInput!){shopSettingsUpdate(input:$i){errors{field message}}}", {"i": settings}, "shopSettingsUpdate")
        print(f"  ✓ Mağaza ayarları: stok rezervasyonu {sp.get('stokRezervasyonDakika')} dk, ürün başına en fazla {sp.get('urunBasinaAzamiAdet')} adet")

    # --- Firma bilgileri (fatura/e-posta) ---
    f = cfg.get("firma", {})
    if _filled(f, ["unvan", "adres1", "ilce", "il", "postaKodu", "telefon"]):
        s.m(
            "mutation($i:AddressInput!){shopAddressUpdate(input:$i){errors{field message}}}",
            {"i": {
                "companyName": f["unvan"], "streetAddress1": f["adres1"], "streetAddress2": f.get("adres2", ""),
                "cityArea": f["ilce"], "city": f["il"], "countryArea": f["il"], "postalCode": f["postaKodu"],
                "phone": f["telefon"], "country": "TR",
            }},
            "shopAddressUpdate",
        )
        print("  ✓ Firma bilgileri güncellendi")
    else:
        print("  · Firma bilgileri boş — magaza-ayarlari.json > firma doldurulunca uygulanacak")

    # --- Kargo teslim süresi ---
    k = cfg.get("kargo", {})
    if k.get("enAzGun") and k.get("enFazlaGun"):
        zones = s.q('query{shippingZones(first:20){edges{node{shippingMethods{id minimumDeliveryDays maximumDeliveryDays}}}}}')["shippingZones"]["edges"]
        for z in zones:
            for m in z["node"]["shippingMethods"] or []:
                if m["minimumDeliveryDays"] != k["enAzGun"] or m["maximumDeliveryDays"] != k["enFazlaGun"]:
                    s.m(
                        "mutation($id:ID!,$a:Int,$b:Int){shippingPriceUpdate(id:$id,input:{minimumDeliveryDays:$a,maximumDeliveryDays:$b}){errors{field message}}}",
                        {"id": m["id"], "a": k["enAzGun"], "b": k["enFazlaGun"]},
                        "shippingPriceUpdate",
                    )
        print(f"  ✓ Kargo teslim süresi: {k['enAzGun']}–{k['enFazlaGun']} iş günü")

    # --- KDV sınıfları (oran girilmişse) ---
    pending = []
    for tc in cfg.get("kdv", {}).get("siniflar", []):
        if tc.get("oran") is None:
            pending.append(tc["ad"])
            continue
        existing = s.q("query($n:String){taxClasses(first:20,filter:{search:$n}){edges{node{id name}}}}", {"n": tc["ad"]})["taxClasses"]["edges"]
        found = next((e["node"] for e in existing if e["node"]["name"] == tc["ad"]), None)
        rate = [{"countryCode": "TR", "rate": float(tc["oran"])}]
        if found:
            tc_id = found["id"]
            s.m("mutation($id:ID!,$r:[CountryRateUpdateInput!]){taxClassUpdate(id:$id,input:{updateCountryRates:$r}){errors{field message}}}",
                {"id": tc_id, "r": rate}, "taxClassUpdate")
        else:
            tc_id = s.m("mutation($n:String!,$r:[CountryRateInput!]){taxClassCreate(input:{name:$n,createCountryRates:$r}){taxClass{id} errors{field message}}}",
                        {"n": tc["ad"], "r": rate}, "taxClassCreate")["taxClass"]["id"]
        for cat in tc.get("kategoriler", []):
            if cat not in cat_ids:
                continue
            prods = s.q("query($c:[ID!]){products(first:100,filter:{categories:$c}){edges{node{id taxClass{id}}}}}", {"c": [cat_ids[cat]]})["products"]["edges"]
            for e in prods:
                if (e["node"]["taxClass"] or {}).get("id") != tc_id:
                    s.m("mutation($id:ID!,$t:ID){productUpdate(id:$id,input:{taxClass:$t}){errors{field message}}}",
                        {"id": e["node"]["id"], "t": tc_id}, "productUpdate")
        print(f"  ✓ KDV sınıfı: {tc['ad']} %{tc['oran']}")
    if pending:
        print(f"  · KDV oranı girilmemiş sınıflar (şimdilik atlandı): {', '.join(pending)}")

    # --- Kategori açıklamaları (boşsa) ---
    for slug, blurb in CATEGORY_BLURBS.items():
        c = s.q("query($s:String!){category(slug:$s){id description}}", {"s": slug})["category"]
        if c and not c["description"]:
            s.m("mutation($id:ID!,$d:JSONString){categoryUpdate(id:$id,input:{description:$d}){errors{field message}}}",
                {"id": c["id"], "d": editorjs_blocks([{"p": blurb}])}, "categoryUpdate")

    # --- Ürün özellikleri (Saklama, İçindekiler, ...) ---
    pt = s.q("query($id:ID!){productType(id:$id){productAttributes{slug}}}", {"id": product_type_id})["productType"]
    assigned = {a["slug"] for a in pt["productAttributes"]}
    to_assign = []
    for a in cfg.get("urunOzellikleri", {}).get("liste", []):
        attr = s.q("query($s:String!){attribute(slug:$s){id}}", {"s": a["slug"]})["attribute"]
        if not attr:
            attr = s.m(
                "mutation($i:AttributeCreateInput!){attributeCreate(input:$i){attribute{id} errors{field message}}}",
                {"i": {"name": a["ad"], "slug": a["slug"], "type": "PRODUCT_TYPE", "inputType": "PLAIN_TEXT",
                       "valueRequired": False, "visibleInStorefront": True}},
                "attributeCreate",
            )["attribute"]
        if a["slug"] not in assigned:
            to_assign.append({"id": attr["id"], "type": "PRODUCT"})
    if to_assign:
        s.m("mutation($pt:ID!,$o:[ProductAttributeAssignInput!]!){productAttributeAssign(productTypeId:$pt,operations:$o){errors{field message}}}",
            {"pt": product_type_id, "o": to_assign}, "productAttributeAssign")
    print("  ✓ Ürün özellikleri hazır: " + ", ".join(a["ad"] for a in cfg.get("urunOzellikleri", {}).get("liste", [])))

    # --- Koleksiyonlar (yoksa oluştur) ---
    for col in cfg.get("koleksiyonlar", []):
        if s.q("query($s:String!){collection(slug:$s){id}}", {"s": col["slug"]})["collection"]:
            print(f"  · Koleksiyon zaten var: {col['ad']} (Dashboard'dan yönetiliyor)")
            continue
        ids = []
        for slug in col.get("urunler", []):
            p = s.q("query($s:String!){product(slug:$s){id}}", {"s": slug})["product"]
            if p:
                ids.append(p["id"])
        cid = s.m(
            "mutation($i:CollectionCreateInput!){collectionCreate(input:$i){collection{id} errors{field message}}}",
            {"i": {"name": col["ad"], "slug": col["slug"], "products": ids}},
            "collectionCreate",
        )["collection"]["id"]
        s.m("mutation($id:ID!,$c:ID!){collectionChannelListingUpdate(id:$id,input:{addChannels:[{channelId:$c,isPublished:true}]}){errors{field message}}}",
            {"id": cid, "c": channel_id}, "collectionChannelListingUpdate")
        print(f"  ✓ Koleksiyon oluşturuldu: {col['ad']} ({len(ids)} ürün)")

    # --- Kuponlar (yoksa oluştur) ---
    for v in cfg.get("kuponlar", []):
        found = s.q("query($q:String){vouchers(first:20,filter:{search:$q}){edges{node{id codes(first:5){edges{node{code}}}}}}}", {"q": v["kod"]})["vouchers"]["edges"]
        if any(c["node"]["code"].upper() == v["kod"].upper() for e in found for c in e["node"]["codes"]["edges"]):
            print(f"  · Kupon zaten var: {v['kod']} (Dashboard'dan yönetiliyor)")
            continue
        vid = s.m(
            "mutation($i:VoucherInput!){voucherCreate(input:$i){voucher{id} errors{field message}}}",
            {"i": {"name": v["ad"], "addCodes": [v["kod"]], "type": "ENTIRE_ORDER", "discountValueType": "PERCENTAGE",
                   "applyOncePerCustomer": bool(v.get("musteriBasinaBirKez"))}},
            "voucherCreate",
        )["voucher"]["id"]
        s.m("mutation($id:ID!,$c:ID!,$d:PositiveDecimal){voucherChannelListingUpdate(id:$id,input:{addChannels:[{channelId:$c,discountValue:$d}]}){errors{field message}}}",
            {"id": vid, "c": channel_id, "d": v["yuzde"]}, "voucherChannelListingUpdate")
        print(f"  ✓ Kupon oluşturuldu: {v['kod']} (%{v['yuzde']})")

    # --- Bilgi sayfaları (yoksa oluştur) ---
    pages = json.loads(SAYFALAR.read_text(encoding="utf-8"))["sayfalar"]
    ptype = s.q('query{pageTypes(first:20){edges{node{id slug}}}}')["pageTypes"]["edges"]
    ptype_id = next((e["node"]["id"] for e in ptype if e["node"]["slug"] == "bilgi-sayfasi"), None)
    if not ptype_id:
        ptype_id = s.m('mutation{pageTypeCreate(input:{name:"Bilgi Sayfası",slug:"bilgi-sayfasi"}){pageType{id} errors{field message}}}',
                       {}, "pageTypeCreate")["pageType"]["id"]
    created = []
    for pg in pages:
        if s.q("query($s:String!){page(slug:$s){id}}", {"s": pg["slug"]})["page"]:
            continue
        s.m("mutation($i:PageCreateInput!){pageCreate(input:$i){page{id} errors{field message}}}",
            {"i": {"slug": pg["slug"], "title": pg["baslik"], "content": editorjs_blocks(pg["bloklar"]),
                   "isPublished": True, "pageType": ptype_id}},
            "pageCreate")
        created.append(pg["baslik"])
    print(f"  ✓ Bilgi sayfaları: {', '.join(created) + ' oluşturuldu' if created else 'hepsi zaten var'}")
