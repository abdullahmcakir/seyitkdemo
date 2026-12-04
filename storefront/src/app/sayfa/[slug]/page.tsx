import { notFound } from "next/navigation";
import { getPage } from "@/lib/saleor";
import { metaDescription, textToHtml } from "@/lib/richtext";

/**
 * Bilgi sayfaları Dashboard > Modeling > Models'den yönetilir (slug ile eşleşir).
 * Aşağıdaki metinler yalnızca Saleor'a ulaşılamazsa gösterilen yedeklerdir.
 * Yasal metinler bir hukuk danışmanıyla hazırlanıp Dashboard'a girilmelidir.
 */
const FALLBACK: Record<string, { title: string; body: string }> = {
  "teslimat-ve-iade": {
    title: "Teslimat ve iade",
    body: "Siparişler soğuk zincirle 1–2 iş günü içinde teslim edilir. Gıda ürünlerinde iade koşulları ve hasarlı teslimat süreci burada açıklanacaktır.",
  },
  "cerez-politikasi": {
    title: "Çerez politikası",
    body: "Sitede kullanılan çerezler ve tercih yönetimi burada açıklanacaktır.",
  },
  kvkk: {
    title: "KVKK aydınlatma metni",
    body: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamındaki aydınlatma metni burada yer alacaktır.",
  },
  "mesafeli-satis": {
    title: "Mesafeli satış sözleşmesi",
    body: "6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği'ne uygun sözleşme metni burada yer alacaktır.",
  },
};

async function load(slug: string) {
  const page = await getPage(slug);
  if (page) return page;
  const fb = FALLBACK[slug];
  return fb ? { title: fb.title, html: textToHtml(fb.body), text: fb.body } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await load(slug);
  return page ? { title: page.title, description: metaDescription(page.text) } : {};
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await load(slug);
  if (!page) notFound();
  return (
    <div className="page container">
      <h1 className="page-title" style={{ fontSize: "clamp(36px,5vw,64px)" }}>
        {page.title}
      </h1>
      {/* page.html lib/richtext.ts içinde izin listesiyle temizlenir */}
      <div className="prose prose--page" dangerouslySetInnerHTML={{ __html: page.html }} />
    </div>
  );
}
