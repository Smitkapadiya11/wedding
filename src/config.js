/* ============ WEDDING DETAILS — edit everything here ============ */
export const W = {
  bride: "Meera",
  groom: "Aarav",
  initials: "M | A",
  brideFamily: "Daughter of Smt. Nisha & Shri Rakesh Shah",
  groomFamily: "Son of Smt. Kavita & Shri Mahesh Patel",
  families: "The Shah & Patel families",
  dateISO: "2027-02-12T18:30:00+05:30",
  dateText: "Friday, 12 February 2027",
  city: "Surat, Gujarat",
  venue: "Sample Lawns & Banquets",
  venueAddr: "Dumas Road, Surat, Gujarat",
  mapQuery: "Dumas Road Surat",
  hostPhone: "", // e.g. "919876543210" — RSVPs arrive here on WhatsApp; blank lets the guest choose
  shareURL: "https://claude.ai/artifact/D7b26AyGTqNRxfGBWC1k9x",
  sample: true, // shows the "sample details" note — set false once real details are in
  events: [
    { n: "Mehendi", date: "2027-02-10", from: "16:00", to: "20:00", dress: "Shades of green", p: "Henna, folk songs and masala chai on the lawns." },
    { n: "Haldi", date: "2027-02-11", from: "10:00", to: "13:00", dress: "Yellow", p: "Turmeric, laughter and plenty of splashing." },
    { n: "Sangeet & Garba", date: "2027-02-11", from: "19:30", to: "23:30", dress: "Chaniya choli / kurta", p: "Family performances, then garba under the lanterns." },
    { n: "Shubh Vivah", date: "2027-02-12", from: "18:30", to: "22:00", dress: "Traditional", p: "Baraat at 5:30 PM, pheras under the mandap." },
    { n: "Reception", date: "2027-02-13", from: "20:00", to: "23:30", dress: "Indo-western", p: "Dinner, music and blessings for the couple." },
  ],
};
/* ================================================================ */

export const fmtDay = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (t) => { let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")} ${ap}`; };
export const guestFromHash = () => {
  const h = decodeURIComponent((location.hash || "").slice(1));
  return /^[a-z0-9-]{2,40}$/i.test(h) ? h.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ") : "";
};
export const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
export const calLink = (e) => {
  const d = e.date.replace(/-/g, ""), f = e.from.replace(":", "") + "00", t = e.to.replace(":", "") + "00";
  const q = new URLSearchParams({ action: "TEMPLATE", text: `${e.n} · ${W.bride} & ${W.groom}`, dates: `${d}T${f}/${d}T${t}`, ctz: "Asia/Kolkata", location: `${W.venue}, ${W.venueAddr}`, details: e.p });
  return "https://calendar.google.com/calendar/render?" + q.toString();
};
export const waLink = (text, phone = "") => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
