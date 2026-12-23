// Data default website (sesuai isi awal index.html)
// Digunakan sebagai fallback jika Firestore belum diisi atau offline.
export const DEFAULT_SITE_DATA = {
  hero: {
    kicker: "Oleh-Oleh Khas Kebumen, sejak 1975",
    title: "Bandeng Presto Duri Lunak H. Tatang",
    desc: "Olahan ikan laut tradisional Kebumen dengan bumbu meresap hingga ke tulang. Dikemas vakum higienis agar tetap segar sebagai lauk keluarga maupun buah tangan.",
    caption: "Sajian segar harian di Pasar Tumenggungan, Kebumen",
    imageUrl: "assets/WhatsApp%20Image%202026-11-19%20at%2015.50.18.jpeg",
    imageRef: ""
  },
  facts: [
    { value: "Sejak 1975", label: "Resep Turun-Temurun Kebumen" },
    { value: "3 Kios Resmi", label: "Pasar Tumenggungan Kebumen" },
    { value: "NIB 2805240059602", label: "Terdaftar Resmi OSS" },
    { value: "P-IRT & Halal", label: "P-IRT 2023305012526-31" }
  ],
  productsSection: {
    title: "Produk Pilihan Kami",
    subtitle: "Dua varian olahan ikan laut unggulan yang diolah setiap hari tanpa bahan pengawet."
  },
  products: [
    {
      id: "prod-bandeng-presto",
      name: "Bandeng Presto Duri Lunak",
      desc: "Ikan bandeng pilihan yang dipresto hingga durinya lunak, gurih, dan siap goreng atau kukus untuk hidangan keluarga.",
      price: "",
      status: "tersedia",
      netto: "500 gr",
      kemasan: "Vakum",
      masaSimpan: "7 Hari",
      komposisi: "Ikan Bandeng & Garam",
      waText: "Halo H. Tatang, saya ingin pesan Bandeng Presto Duri Lunak (500 gr).",
      buttonText: "Pesan Bandeng Presto",
      imageUrl: "assets/foto-2.jpeg",
      imageRef: ""
    },
    {
      id: "prod-pindang-tongkol",
      name: "Pindang Tongkol",
      desc: "Potongan ikan tongkol tuna segar yang diolah tradisional, praktis untuk digoreng, dibumbu balado, atau lauk harian.",
      price: "",
      status: "tersedia",
      netto: "500 gr",
      kemasan: "Vakum",
      masaSimpan: "7 Hari",
      komposisi: "Ikan Tongkol & Garam",
      waText: "Halo H. Tatang, saya ingin pesan Pindang Tongkol (500 gr).",
      buttonText: "Pesan Pindang Tongkol",
      imageUrl: "assets/foto-1.jpeg",
      imageRef: ""
    }
  ],
  about: {
    title: "Warisan Rasa Kebumen Sejak 1975",
    desc: "Berdiri sejak tahun 1975 di Kebumen, Bandeng Presto Duri Lunak H. Tatang menjaga cita rasa otentik olahan ikan laut tradisional. Setiap potong ikan diolah dengan bahan alami tanpa pengawet agar aman dinikmati seluruh anggota keluarga.",
    values: [
      {
        title: "Bahan Alami:",
        desc: "Hanya menggunakan ikan segar pilihan dan garam, tanpa bahan pengawet buatan."
      },
      {
        title: "Kemasan Vakum Higienis:",
        desc: "Menjaga kesegaran hingga 7 hari sehingga aman dibawa perjalanan jauh sebagai oleh-oleh."
      },
      {
        title: "Legalitas Usaha Resmi:",
        desc: "Terdaftar dengan NIB 2805240059602, SPP-IRT P-IRT 2023305012526-31, dan jaminan produk Halal."
      }
    ]
  },
  location: {
    title: "Lokasi Kios & Produksi",
    intro: "Kunjungi langsung kios kami di Pasar Tumenggungan, Kabupaten Kebumen, atau hubungi kami terlebih dahulu untuk pemesanan dalam jumlah banyak.",
    kiosks: [
      "Kios Blok A No. 38, Pasar Tumenggungan",
      "Kios Blok A No. 48, Pasar Tumenggungan",
      "Kios Dalam Pasar Blok C No. 09, Pasar Tumenggungan"
    ],
    production: "Wonoyoso, Kabupaten Kebumen, Jawa Tengah",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pasar+Tumenggungan+Kebumen"
  },
  contact: {
    title: "Pemesanan & Media Sosial",
    desc: "Tanyakan ketersediaan stok harian, harga terbaru, atau pemesanan oleh-oleh langsung melalui WhatsApp kami.",
    waNumber: "6281388915750",
    waDisplay: "0813-8891-5750",
    email: "bandenghajitatang@gmail.com",
    instagramHandle: "@bandenghajitatang",
    instagramUrl: "https://instagram.com/bandenghajitatang",
    tiktokHandle: "@bandenghajitatang",
    tiktokUrl: "https://tiktok.com/@bandenghajitatang",
    facebookName: "Bandeng Haji Tatang"
  },
  footer: {
    brand: "Bandeng Presto Duri Lunak H. Tatang",
    meta: "Pasar Tumenggungan, Kebumen · NIB 2805240059602 · P-IRT 2023305012526-31"
  }
};
