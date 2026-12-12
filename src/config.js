/* =====================================================================
   KANKOTRI DETAILS — edit everything here for each couple.
   Every text has a Gujarati (gu) and English (en) version.
   ===================================================================== */
export const W = {
  faith: "hindu", // "hindu" | "jain" | "swaminarayan" — sets the invocation, greeting and symbols
  defaultLang: "gu", // "gu" or "en" — what guests see first

  bride: { gu: "મીરા", en: "Meera" },
  groom: { gu: "આરવ", en: "Aarav" },
  initials: { gu: "મ | આ", en: "M | A" },
  brideParents: { gu: "શ્રીમતી નિશાબેન તથા શ્રી રાકેશભાઈ શાહ", en: "Smt. Nishaben & Shri Rakeshbhai Shah" },
  groomParents: { gu: "શ્રીમતી કવિતાબેન તથા શ્રી મહેશભાઈ પટેલ", en: "Smt. Kavitaben & Shri Maheshbhai Patel" },
  brideCity: { gu: "સુરત", en: "Surat" },
  groomCity: { gu: "અમદાવાદ", en: "Ahmedabad" },

  weddingDate: "2027-02-12",
  dateISO: "2027-02-12T18:30:00+05:30", // the moment of Hast Melap — drives the countdown
  tithi: { gu: "", en: "" }, // optional, e.g. { gu: "મહા સુદ ...  વિ.સં. ....", en: "Maha Sud ... V.S. ...." }

  venue: { gu: "સેમ્પલ લૉન્સ એન્ડ બેન્ક્વેટ્સ", en: "Sample Lawns & Banquets" },
  venueAddr: { gu: "ડુમસ રોડ, સુરત, ગુજરાત", en: "Dumas Road, Surat, Gujarat" },
  city: { gu: "સુરત", en: "Surat" },
  mapQuery: "Dumas Road Surat",

  hostPhone: "", // e.g. "919876543210" — RSVPs arrive here on WhatsApp; blank lets the guest choose
  shareURL: "https://wedding-iota-seven-47.vercel.app/",
  sample: true, // shows the "sample details" note — set false once real details are in

  // દર્શનાભિલાષી — family members eager to see the guests
  darshan: {
    gu: ["શ્રી રમણલાલ શાહ (દાદા)", "શ્રીમતી સવિતાબેન શાહ (દાદી)", "શ્રી હિતેશભાઈ તથા શ્રીમતી પૂજાબેન શાહ", "શ્રી કેતનભાઈ તથા શ્રીમતી રીનાબેન મહેતા (મામા)"],
    en: ["Shri Ramanlal Shah (grandfather)", "Smt. Savitaben Shah (grandmother)", "Shri Hiteshbhai & Smt. Poojaben Shah", "Shri Ketanbhai & Smt. Reenaben Mehta (maternal uncle)"],
  },
  // સ્વાગતોત્સુક — those waiting to welcome guests
  swagat: {
    gu: ["શાહ પરિવાર, સુરત", "મહેતા પરિવાર, વડોદરા", "સર્વે સગાં-સ્નેહીજનો"],
    en: ["The Shah family, Surat", "The Mehta family, Vadodara", "All our relatives and friends"],
  },
  // ટહુકો — the children's line every Gujarati kankotri carries
  tahuko: {
    gu: "મારા ફોઈના લગ્નમાં જરૂર જરૂર આવજો હોં! — નાનકડી ક્રિશા અને વિવાન",
    en: "Please, please come to my aunt's wedding! — little Krisha & Vivaan",
  },

  events: [
    { n: { gu: "ગણેશ સ્થાપના", en: "Ganesh Sthapana" }, date: "2027-02-10", from: "09:00", to: "11:30",
      dress: { gu: "પરંપરાગત", en: "Traditional" },
      p: { gu: "શ્રી ગણેશજીના આશીર્વાદ અને મંડપ મુહૂર્ત સાથે શુભ આરંભ.", en: "Lord Ganesh is welcomed and the mandap muhurat begins the celebrations." } },
    { n: { gu: "મહેંદી રસમ", en: "Mehendi" }, date: "2027-02-10", from: "16:00", to: "20:00",
      dress: { gu: "લીલા રંગના વસ્ત્રો", en: "Shades of green" },
      p: { gu: "મહેંદી, લગ્નગીતો અને મસાલા ચાની મહેફિલ.", en: "Henna, lagna geet and masala chai." } },
    { n: { gu: "પીઠી", en: "Pithi" }, date: "2027-02-11", from: "10:00", to: "13:00",
      dress: { gu: "પીળો", en: "Yellow" },
      p: { gu: "હળદર-ચંદનની પીઠી, હાસ્ય અને આશીર્વાદ.", en: "Turmeric and sandalwood, laughter and blessings." } },
    { n: { gu: "રાસ-ગરબા", en: "Raas-Garba" }, date: "2027-02-11", from: "20:00", to: "23:59",
      dress: { gu: "ચણિયાચોળી / કેડિયું", en: "Chaniya choli / kediyu" },
      p: { gu: "ઢોલના તાલે ગરબા અને દાંડિયા રાસની રમઝટ.", en: "Garba and dandiya raas to the beat of the dhol." } },
    { n: { gu: "હસ્તમેળાપ", en: "Hast Melap" }, date: "2027-02-12", from: "17:30", to: "21:00",
      dress: { gu: "પરંપરાગત", en: "Traditional" },
      p: { gu: "સાંજે ૫:૩૦ જાન આગમન, ૬:૩૦ હસ્તમેળાપ અને ચાર મંગળ ફેરા.", en: "The jaan arrives at 5:30 PM; Hast Melap and the four mangal pheras at 6:30 PM." } },
    { n: { gu: "સ્નેહભોજન", en: "Reception Dinner" }, date: "2027-02-12", from: "21:00", to: "23:30",
      dress: { gu: "ઇન્ડો-વેસ્ટર્ન", en: "Indo-western" },
      p: { gu: "સ્નેહભોજન અને નવદંપતીને શુભાશિષ.", en: "Dinner and blessings for the newlyweds." } },
  ],
};

/* ---------- faith presets ---------- */
export const FAITH = {
  hindu: { invocation: { gu: "॥ શ્રી ગણેશાય નમઃ ॥", en: "॥ Shri Ganeshaya Namah ॥" }, greet: { gu: "જય શ્રી કૃષ્ણ", en: "Jai Shri Krishna" }, sathiya: true },
  jain: { invocation: { gu: "॥ નમો અરિહંતાણં ॥", en: "॥ Namo Arihantanam ॥" }, greet: { gu: "જય જિનેન્દ્ર", en: "Jai Jinendra" }, sathiya: true },
  swaminarayan: { invocation: { gu: "॥ જય શ્રી સ્વામિનારાયણ ॥", en: "॥ Jai Shri Swaminarayan ॥" }, greet: { gu: "જય સ્વામિનારાયણ", en: "Jai Swaminarayan" }, sathiya: true },
};
export const faith = () => FAITH[W.faith] || FAITH.hindu;

/* ---------- helpers ---------- */
export const tr = (o, lang) => (o && (o[lang] ?? o.en)) || "";
const GU_DIG = "૦૧૨૩૪૫૬૭૮૯";
export const num = (n, lang) => (lang === "gu" ? String(n).replace(/\d/g, (d) => GU_DIG[d]) : String(n));
export const fmtDate = (d, lang, opts = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) =>
  new Date(d + "T00:00:00").toLocaleDateString(lang === "gu" ? "gu-IN-u-nu-gujr" : "en-IN", opts);
export const fmtDay = (d, lang) => fmtDate(d, lang, { weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (t, lang) => {
  let [h, m] = t.split(":").map(Number);
  if (lang === "gu") {
    const part = h < 12 ? "સવારે" : h < 16 ? "બપોરે" : h < 19 ? "સાંજે" : "રાત્રે";
    return `${part} ${num(h % 12 || 12, "gu")}:${num(String(m).padStart(2, "0"), "gu")}`;
  }
  const ap = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${ap}`;
};
export const guestFromHash = () => {
  let h = ""; try { h = decodeURIComponent((location.hash || "").slice(1)); } catch { return ""; }
  if (!/^[\p{L}\p{M}0-9-]{2,60}$/u.test(h)) return "";
  return h.split("-").filter(Boolean).map((w) => (/^[a-z]/i.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w)).join(" ");
};
export const slug = (s) => s.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^\p{L}\p{M}0-9-]/gu, "").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
export const calLink = (e, lang) => {
  const d = e.date.replace(/-/g, ""), f = e.from.replace(":", "") + "00", t = e.to.replace(":", "") + "00";
  const q = new URLSearchParams({ action: "TEMPLATE", text: `${tr(e.n, lang)} · ${tr(W.bride, lang)} & ${tr(W.groom, lang)}`, dates: `${d}T${f}/${d}T${t}`, ctz: "Asia/Kolkata", location: `${tr(W.venue, "en")}, ${tr(W.venueAddr, "en")}`, details: tr(e.p, lang) });
  return "https://calendar.google.com/calendar/render?" + q.toString();
};
export const waLink = (text, phone = "") => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
