// Contact details shown across the site.
const addressLines = [
  "Eski Habipler Mah. Nergisler Sk.",
  "No: 5, Daire: 1",
  "Sultangazi / İstanbul",
];
const mapQuery = encodeURIComponent(
  "Eski Habipler Mahallesi, Nergisler Sokak No:5, Sultangazi, İstanbul",
);

export const site = {
  name: "Miras Form Mobilya",
  company:
    "Nova Labs Group Yazılım Teknoloji ve Dijital Pazarlama Hizmetleri Limited Şirketi",
  phone: "+90 582 566 42 14",
  phoneHref: "tel:+905825664214",
  // International format without "+" or spaces, used for wa.me links
  whatsapp: "905825664214",
  whatsappHref: "https://wa.me/905825664214",
  email: "info@formiras.com",
  emailHref: "mailto:info@formiras.com",
  addressLines,
  address: addressLines.join(", "),
  // Keyless Google Maps embed and a directions link for the same place
  mapEmbed: `https://www.google.com/maps?q=${mapQuery}&hl=tr&z=16&output=embed`,
  mapDirections: `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`,
};

export const nav = [
  { label: "Hizmetler", href: "#hizmetler" },
  { label: "Süreç", href: "#surec" },
  { label: "Restorasyon", href: "#restorasyon" },
  { label: "İletişim", href: "#iletisim" },
];

export const ctaLabel = "Teklif Alın";
