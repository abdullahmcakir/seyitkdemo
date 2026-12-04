"""
Seyit Keçeci kataloğunu Saleor'a yükler (tekrar çalıştırılabilir / idempotent).

Oluşturur:
  - "tr" kanalı (TRY, ödemesiz sipariş = kapıda ödeme açık)
  - Depo + Türkiye kargo bölgesi (89 TL; 750 TL üzeri ücretsiz)
  - Kategoriler, ürün tipi, "Gramaj" varyant özelliği
  - storefront/src/lib/catalog.json içindeki tüm ürünler, varyantlar, fiyatlar, stoklar

Kullanım:
  python seed.py --email admin@example.com --password <şifre> [--api http://localhost:8000/graphql/]
"""

import argparse
import json
import mimetypes
import pathlib
import sys
import urllib.request
import uuid

import magaza_ayarlari

ROOT = pathlib.Path(__file__).resolve().parent
CATALOG = ROOT.parent / "storefront" / "src" / "lib" / "catalog.json"
# catalog.json'daki "imageUrl": "/products/x.jpg" → storefront/public/products/x.jpg
PUBLIC = ROOT.parent / "storefront" / "public"

CATEGORIES = {
    "sut": "Süt",
    "yogurt-ayran": "Yoğurt & Ayran",
    "peynir": "Peynir",
    "tereyagi-kaymak": "Tereyağı & Kaymak",
    "kahvalti-setleri": "Kahvaltı Setleri",
}

CHANNEL = "tr"
SHIPPING_PRICE = 89
# Değiştirirseniz storefront/src/lib/site.ts > freeShippingFrom'u da güncelleyin (sepet/ödeme ipucu).
# Not: bu değerler yalnızca kargo bölgesi ilk oluşturulurken kullanılır; sonrası Dashboard'dan.
FREE_SHIPPING_FROM = 750


class Saleor:
    def __init__(self, api: str):
        self.api = api
        self.token = None

    def q(self, query: str, variables: dict | None = None) -> dict:
        body = json.dumps({"query": query, "variables": variables or {}}).encode()
        req = urllib.request.Request(self.api, data=body, headers={"Content-Type": "application/json"})
        if self.token:
            req.add_header("Authorization", f"Bearer {self.token}")
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read())
        if data.get("errors"):
            raise RuntimeError(json.dumps(data["errors"], ensure_ascii=False))
        return data["data"]

    def upload(self, query: str, variables: dict, file_var: str, path: pathlib.Path, key: str) -> dict:
        """GraphQL multipart isteğiyle dosya yükler (productMediaCreate gibi)."""
        boundary = uuid.uuid4().hex
        ops = json.dumps({"query": query, "variables": {**variables, file_var: None}})
        fmap = json.dumps({"0": [f"variables.{file_var}"]})
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        parts = [
            f'--{boundary}\r\nContent-Disposition: form-data; name="operations"\r\n\r\n{ops}\r\n'.encode(),
            f'--{boundary}\r\nContent-Disposition: form-data; name="map"\r\n\r\n{fmap}\r\n'.encode(),
            f'--{boundary}\r\nContent-Disposition: form-data; name="0"; filename="{path.name}"\r\n'
            f"Content-Type: {ctype}\r\n\r\n".encode() + path.read_bytes() + b"\r\n",
            f"--{boundary}--\r\n".encode(),
        ]
        req = urllib.request.Request(
            self.api, data=b"".join(parts), headers={"Content-Type": f"multipart/form-data; boundary={boundary}"}
        )
        req.add_header("Authorization", f"Bearer {self.token}")
        with urllib.request.urlopen(req, timeout=120) as r:
            data = json.loads(r.read())
        if data.get("errors"):
            raise RuntimeError(json.dumps(data["errors"], ensure_ascii=False))
        payload = data["data"][key]
        if payload.get("errors"):
            raise RuntimeError(f"{key}: {json.dumps(payload['errors'], ensure_ascii=False)}")
        return payload

    def m(self, query: str, variables: dict, key: str) -> dict:
        """Mutation çalıştırır ve payload içindeki errors alanını kontrol eder."""
        payload = self.q(query, variables)[key]
        if payload.get("errors"):
            raise RuntimeError(f"{key}: {json.dumps(payload['errors'], ensure_ascii=False)}")
        return payload


def editorjs(text: str) -> str:
    return json.dumps({"time": 0, "blocks": [{"type": "paragraph", "data": {"text": text}}], "version": "2.24.3"})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", default="http://localhost:8000/graphql/")
    ap.add_argument("--email", required=True)
    ap.add_argument("--password", required=True)
    args = ap.parse_args()

    s = Saleor(args.api)
    s.token = s.m(
        "mutation($e:String!,$p:String!){tokenCreate(email:$e,password:$p){token errors{field message}}}",
        {"e": args.email, "p": args.password},
        "tokenCreate",
    )["token"]
    print("✓ Giriş yapıldı")

    # --- Kanal ---
    ch = s.q("query($s:String!){channel(slug:$s){id}}", {"s": CHANNEL})["channel"]
    if not ch:
        ch = s.m(
            """mutation($i:ChannelCreateInput!){channelCreate(input:$i){channel{id} errors{field message}}}""",
            {
                "i": {
                    "name": "Türkiye",
                    "slug": CHANNEL,
                    "currencyCode": "TRY",
                    "defaultCountry": "TR",
                    "orderSettings": {"allowUnpaidOrders": True, "automaticallyConfirmAllNewOrders": True},
                }
            },
            "channelCreate",
        )["channel"]
        print("✓ Kanal oluşturuldu")
    channel_id = ch["id"]

    # --- Depo ---
    wh = s.q('query{warehouses(first:1,filter:{slugs:["merkez-depo"]}){edges{node{id}}}}')["warehouses"]["edges"]
    if wh:
        warehouse_id = wh[0]["node"]["id"]
    else:
        # TODO: Gerçek depo adresi ile güncelleyin
        warehouse_id = s.m(
            """mutation($i:WarehouseCreateInput!){createWarehouse(input:$i){warehouse{id} errors{field message}}}""",
            {
                "i": {
                    "name": "Merkez Depo",
                    "slug": "merkez-depo",
                    "email": "depo@example.com",
                    "address": {
                        "streetAddress1": "Merkez Mah. Süt Sok. No:1",
                        "city": "Ankara",
                        "cityArea": "Çankaya",
                        "countryArea": "Ankara",
                        "postalCode": "06000",
                        "country": "TR",
                    },
                }
            },
            "createWarehouse",
        )["warehouse"]["id"]
        print("✓ Depo oluşturuldu")
    s.m(
        "mutation($id:ID!,$w:[ID!]){channelUpdate(id:$id,input:{isActive:true,addWarehouses:$w}){errors{field message}}}",
        {"id": channel_id, "w": [warehouse_id]},
        "channelUpdate",
    )

    # --- Kargo bölgesi ---
    zones = s.q('query{shippingZones(first:10,filter:{search:"Türkiye"}){edges{node{id name}}}}')["shippingZones"]["edges"]
    if not zones:
        zone_id = s.m(
            """mutation($i:ShippingZoneCreateInput!){shippingZoneCreate(input:$i){shippingZone{id} errors{field message}}}""",
            {"i": {"name": "Türkiye", "countries": ["TR"], "addWarehouses": [warehouse_id], "addChannels": [channel_id]}},
            "shippingZoneCreate",
        )["shippingZone"]["id"]
        for name, price, min_p, max_p in [
            ("Soğuk zincir kargo", SHIPPING_PRICE, 0, FREE_SHIPPING_FROM - 0.01),
            ("Ücretsiz soğuk zincir kargo", 0, FREE_SHIPPING_FROM, None),
        ]:
            sm = s.m(
                """mutation($i:ShippingPriceInput!){shippingPriceCreate(input:$i){shippingMethod{id} errors{field message}}}""",
                {"i": {"name": name, "shippingZone": zone_id, "type": "PRICE"}},
                "shippingPriceCreate",
            )["shippingMethod"]["id"]
            listing = {"channelId": channel_id, "price": price, "minimumOrderPrice": min_p}
            if max_p is not None:
                listing["maximumOrderPrice"] = max_p
            s.m(
                """mutation($id:ID!,$i:ShippingMethodChannelListingInput!){shippingMethodChannelListingUpdate(id:$id,input:$i){errors{field message}}}""",
                {"id": sm, "i": {"addChannels": [listing]}},
                "shippingMethodChannelListingUpdate",
            )
        print("✓ Kargo bölgesi ve yöntemleri oluşturuldu")

    # --- Varyant özelliği ---
    attr = s.q('query{attribute(slug:"gramaj"){id}}')["attribute"]
    if not attr:
        attr = s.m(
            """mutation{attributeCreate(input:{name:"Gramaj",slug:"gramaj",type:PRODUCT_TYPE,inputType:DROPDOWN,valueRequired:true}){attribute{id} errors{field message}}}""",
            {},
            "attributeCreate",
        )["attribute"]
    attr_id = attr["id"]

    # --- Ürün tipi ---
    pt = s.q('query{productTypes(first:1,filter:{search:"Süt Ürünü"}){edges{node{id}}}}')["productTypes"]["edges"]
    if pt:
        product_type_id = pt[0]["node"]["id"]
    else:
        product_type_id = s.m(
            """mutation{productTypeCreate(input:{name:"Süt Ürünü",slug:"sut-urunu",hasVariants:true,isShippingRequired:true,kind:NORMAL}){productType{id} errors{field message}}}""",
            {},
            "productTypeCreate",
        )["productType"]["id"]
        s.m(
            """mutation($pt:ID!,$a:ID!){productAttributeAssign(productTypeId:$pt,operations:[{id:$a,type:VARIANT,variantSelection:true}]){errors{field message}}}""",
            {"pt": product_type_id, "a": attr_id},
            "productAttributeAssign",
        )
        print("✓ Ürün tipi oluşturuldu")

    # --- Kategoriler ---
    cat_ids = {}
    for slug, name in CATEGORIES.items():
        c = s.q("query($s:String!){category(slug:$s){id}}", {"s": slug})["category"]
        if not c:
            c = s.m(
                """mutation($i:CategoryInput!){categoryCreate(input:$i){category{id} errors{field message}}}""",
                {"i": {"name": name, "slug": slug}},
                "categoryCreate",
            )["category"]
        cat_ids[slug] = c["id"]
    print("✓ Kategoriler hazır")

    # --- Ürünler ---
    products = json.loads(CATALOG.read_text(encoding="utf-8"))
    for p in products:
        meta = [{"key": "art", "value": p["art"]}, {"key": "tone", "value": p["tone"]}]
        for key in ("badge", "tag"):
            if p.get(key):
                meta.append({"key": key, "value": p[key]})
        existing = s.q("query($s:String!){product(slug:$s){id media{id}}}", {"s": p["slug"]})["product"]
        if existing:
            # Görsel bilgilerini (art/tone/badge/tag) catalog.json ile eşitle
            s.m(
                "mutation($id:ID!,$m:[MetadataInput!]!){updateMetadata(id:$id,input:$m){errors{field message}}}",
                {"id": existing["id"], "m": meta},
                "updateMetadata",
            )
            note = upload_image(s, existing["id"], p, has_media=bool(existing["media"]))
            print(f"  · {p['name']} zaten var, görsel bilgileri güncellendi{note}")
            continue
        pid = s.m(
            """mutation($i:ProductCreateInput!){productCreate(input:$i){product{id} errors{field message}}}""",
            {
                "i": {
                    "productType": product_type_id,
                    "category": cat_ids[p["category"]],
                    "name": p["name"],
                    "slug": p["slug"],
                    "description": editorjs(p["description"]),
                    "metadata": meta,
                }
            },
            "productCreate",
        )["product"]["id"]
        s.m(
            """mutation($id:ID!,$c:ID!){productChannelListingUpdate(id:$id,input:{updateChannels:[{channelId:$c,isPublished:true,visibleInListings:true,isAvailableForPurchase:true}]}){errors{field message}}}""",
            {"id": pid, "c": channel_id},
            "productChannelListingUpdate",
        )
        for v in p["variants"]:
            vid = s.m(
                """mutation($i:ProductVariantCreateInput!){productVariantCreate(input:$i){productVariant{id} errors{field message}}}""",
                {
                    "i": {
                        "product": pid,
                        "name": v["name"],
                        "sku": v["id"].upper(),
                        "attributes": [{"id": attr_id, "dropdown": {"value": v["name"]}}],
                        "trackInventory": True,
                        "stocks": [{"warehouse": warehouse_id, "quantity": 100 if v["inStock"] else 0}],
                    }
                },
                "productVariantCreate",
            )["productVariant"]["id"]
            s.m(
                """mutation($id:ID!,$c:ID!,$p:PositiveDecimal!){productVariantChannelListingUpdate(id:$id,input:[{channelId:$c,price:$p}]){errors{field message}}}""",
                {"id": vid, "c": channel_id, "p": v["price"]},
                "productVariantChannelListingUpdate",
            )
        note = upload_image(s, pid, p, has_media=False)
        print(f"  ✓ {p['name']}{note}")

    magaza_ayarlari.uygula(s, channel_id, cat_ids, product_type_id)

    print("\nTamamlandı. Dashboard: http://localhost:9000/")


def upload_image(s: "Saleor", product_id: str, p: dict, has_media: bool) -> str:
    """Ürünün Saleor'da görseli yoksa catalog.json'daki yerel fotoğrafı yükler.
    Dashboard'dan elle yüklenmiş görsellere dokunmaz."""
    rel = p.get("imageUrl")
    if not rel or has_media:
        return ""
    path = PUBLIC / rel.lstrip("/")
    if not path.is_file():
        return f" (görsel bulunamadı: {rel})"
    s.upload(
        "mutation($p:ID!,$img:Upload,$alt:String){productMediaCreate(input:{product:$p,image:$img,alt:$alt}){errors{field message}}}",
        {"p": product_id, "alt": p["name"]},
        "img",
        path,
        "productMediaCreate",
    )
    return " + fotoğraf yüklendi"


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa: BLE001
        print(f"HATA: {e}", file=sys.stderr)
        sys.exit(1)
