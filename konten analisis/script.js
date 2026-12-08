// Mempermudah pemanggilan elemen HTML berdasarkan ID
const $ = (id) => document.getElementById(id);

// Nama penyimpanan data di browser
const STORAGE_KEY = "instiki_tiktok_analytics";

// Data awal
let data = {
  performance: {
    title: "Konten Promosi INSTIKI",
    views: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    date: "",
  },
  comments: [],
};

let charts = {};

// Mengambil data yang tersimpan di browser
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (saved) {
      data = saved;
    }
  } catch (e) {
    console.log("Data belum tersedia.");
  }
}

// Menyimpan data ke browser
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Mengambil angka dari input
function number(id) {
  return Math.max(0, Number($(id).value) || 0);
}

// Mengubah angka menjadi format Indonesia
function format(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

// Mengamankan teks komentar sebelum ditampilkan
function safe(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}

// Menampilkan pemberitahuan
function notify(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";

  setTimeout(() => {
    $("toast").style.display = "none";
  }, 2200);
}

// Menghitung jumlah komentar berdasarkan kategori atau sentimen
function tally(field, labels) {
  return labels.map(
    (label) => data.comments.filter((c) => c[field] === label).length,
  );
}

// Membuat grafik menggunakan Chart.js
function draw(id, type, labels, values, label) {
  if (charts[id]) {
    charts[id].destroy();
  }

  charts[id] = new Chart($(id), {
    type: type,

    data: {
      labels: labels,
      datasets: [
        {
          label: label,
          data: values,
          backgroundColor: [
            "#8064c6",
            "#d89bb7",
            "#83b5a2",
            "#e5bd7b",
            "#91a7cf",
            "#b4a2ca",
          ],
          borderWidth: 1,
          borderRadius: type === "bar" ? 7 : 0,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: type === "doughnut",
          position: "bottom",
          labels: {
            boxWidth: 10,
            font: {
              size: 10,
            },
          },
        },
      },

      scales:
        type === "bar"
          ? {
              y: {
                beginAtZero: true,
                ticks: {
                  precision: 0,
                },
              },
              x: {
                grid: {
                  display: false,
                },
              },
            }
          : {},
    },
  });
}

// Memperbarui seluruh tampilan dashboard
function render() {
  const p = data.performance;
  const comments = data.comments;

  const cats = [
    "Apresiasi kampus",
    "Apresiasi kreator",
    "Dukungan dan motivasi",
    "Pertanyaan / informasi",
    "Kritik / saran",
    "Lainnya",
  ];

  const sentiments = ["Positif", "Netral", "Negatif"];

  // Menghitung engagement rate
  const er = p.views
    ? ((p.likes + p.comments + p.shares + p.saves) / p.views) * 100
    : 0;

  // Memperbarui kartu statistik
  $("viewsVal").textContent = format(p.views);
  $("likesVal").textContent = format(p.likes);
  $("commentsVal").textContent = format(comments.length);
  $("erVal").textContent = er.toFixed(2) + "%";

  $("videoTitle").textContent = p.title || "Konten Promosi INSTIKI";

  // Grafik performa interaksi
  draw(
    "performanceChart",
    "bar",
    ["Likes", "Komentar", "Shares", "Favorites"],
    [p.likes, p.comments, p.shares, p.saves],
    "Interaksi",
  );

  // Grafik kategori komentar
  draw("categoryChart", "doughnut", cats, tally("category", cats), "Komentar");

  // Grafik kategori pada halaman insight
  draw(
    "insightCategoryChart",
    "bar",
    cats,
    tally("category", cats),
    "Komentar",
  );

  // Grafik sentimen
  draw(
    "sentimentChart",
    "doughnut",
    sentiments,
    tally("sentiment", sentiments),
    "Sentimen",
  );

  // Memperbarui jumlah komentar
  $("commentTotal").textContent = comments.length + " komentar tercatat";

  // Menampilkan daftar komentar
  $("commentRows").innerHTML = comments.length
    ? comments
        .map(
          (c, i) => `
            <tr>
                <td>${safe(c.text)}</td>

                <td>
                    <span class="tag">
                        ${safe(c.category)}
                    </span>
                </td>

                <td>
                    <span class="tag ${
                      c.sentiment === "Positif"
                        ? "pos"
                        : c.sentiment === "Negatif"
                          ? "neg"
                          : "neu"
                    }">
                        ${safe(c.sentiment)}
                    </span>
                </td>

                <td>
                    <button class="delete"
                        onclick="deleteComment(${i})">
                        Hapus
                    </button>
                </td>
            </tr>
        `,
        )
        .join("")
    : `
            <tr>
                <td colspan="4" class="empty">
                    Belum ada komentar.
                </td>
            </tr>
        `;

  // Membuat ringkasan analisis
  let insights = [];

  if (comments.length) {
    const sorted = cats
      .map((name, i) => ({
        name: name,
        count: tally("category", cats)[i],
      }))
      .sort((a, b) => b.count - a.count);

    const sent = tally("sentiment", sentiments);

    insights.push(`Ada ${comments.length} komentar yang telah dianalisis.`);

    if (sorted[0].count) {
      insights.push(
        `Kategori terbanyak adalah ${sorted[0].name} sebanyak ${sorted[0].count} komentar.`,
      );
    }

    insights.push(
      `Sentimen komentar terdiri dari ${sent[0]} positif, ${sent[1]} netral, dan ${sent[2]} negatif.`,
    );
  } else {
    insights.push(
      "Belum ada komentar. Tambahkan komentar TikTok untuk mengetahui respons audiens.",
    );
  }

  if (p.views) {
    insights.push(
      `Video memperoleh ${format(p.views)} views dengan engagement rate ${er.toFixed(2)}%.`,
    );
  } else {
    insights.push(
      "Data performa belum dimasukkan sehingga engagement rate belum dapat dihitung.",
    );
  }

  const html = insights
    .map((x) => `<div class="insight">${safe(x)}</div>`)
    .join("");

  $("summary").innerHTML = html;
  $("insightSummary").innerHTML = html;
}

// Menghapus komentar
window.deleteComment = function (index) {
  data.comments.splice(index, 1);

  saveData();
  render();

  notify("Komentar dihapus.");
};

// Mengatur perpindahan halaman melalui menu
document.querySelectorAll("nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("nav button")
      .forEach((b) => b.classList.remove("active"));

    btn.classList.add("active");

    document
      .querySelectorAll(".page")
      .forEach((p) => p.classList.remove("active"));

    $(btn.dataset.page).classList.add("active");

    $("heading").textContent = {
      dashboard: "Dashboard Overview",
      performance: "Input Data Performa",
      comments: "Analisis Komentar",
      insights: "Audience Insight",
    }[btn.dataset.page];
  });
});

// Menyimpan data performa TikTok
$("savePerformance").onclick = () => {
  data.performance = {
    title: $("pTitle").value.trim() || "Konten Promosi INSTIKI",
    views: number("pViews"),
    likes: number("pLikes"),
    comments: number("pComments"),
    shares: number("pShares"),
    saves: number("pSaves"),
    date: $("pDate").value,
  };

  saveData();
  render();

  notify("Data performa tersimpan.");
};

// Mengosongkan form performa
$("clearPerformance").onclick = () => {
  [
    "pTitle",
    "pViews",
    "pLikes",
    "pComments",
    "pShares",
    "pSaves",
    "pDate",
  ].forEach((id) => {
    $(id).value = "";
  });
};

// Menambahkan komentar
$("addComment").onclick = () => {
  const text = $("commentText").value.trim();

  if (!text) {
    notify("Masukkan teks komentar terlebih dahulu.");
    return;
  }

  data.comments.push({
    text: text,
    category: $("category").value,
    sentiment: $("sentiment").value,
  });

  $("commentText").value = "";

  saveData();
  render();

  notify("Komentar ditambahkan.");
};

// Mengekspor komentar ke CSV
$("exportCSV").onclick = () => {
  const rows = [
    ["Komentar", "Kategori", "Sentimen"],
    ...data.comments.map((c) => [c.text, c.category, c.sentiment]),
  ];

  const csv = rows
    .map((row) =>
      row.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(","),
    )
    .join("\n");

  const link = document.createElement("a");

  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], {
      type: "text/csv;charset=utf-8",
    }),
  );

  link.download = "analisis-komentar-instiki.csv";
  link.click();

  URL.revokeObjectURL(link.href);
};

// Memuat data ketika website dibuka
loadData();

// Mengisi kembali form dengan data yang tersimpan
$("pTitle").value = data.performance.title || "";
$("pViews").value = data.performance.views || "";
$("pLikes").value = data.performance.likes || "";
$("pComments").value = data.performance.comments || "";
$("pShares").value = data.performance.shares || "";
$("pSaves").value = data.performance.saves || "";
$("pDate").value = data.performance.date || "";

// Menampilkan data awal
render();
