# CSVNest Lite (Offline, Single-Page)

এই প্রোজেক্টটি একটি **স্ট্যাটিক ওয়েবঅ্যাপ** — যেখানে আপনি CSV/TSV ফাইল **Upload → Preview → Filter/Sort → Export (CSV/JSON)** করতে পারবেন। সবকিছু ব্রাউজারের ভেতরেই প্রসেস হয়; কোনো সার্ভার বা ডাটাবেস লাগবে না।

## কী কী আছে
- Drag & Drop অথবা বাটন দিয়ে আপলোড
- Delimiter auto-detect (কমা/সেমিকোলন/ট্যাব/পাইপ)
- Header on/off
- Filter (ইনস্ট্যান্ট সার্চ), Sort (হেডারে ক্লিক)
- Pagination (25/50/100/200)
- Columns chooser (কোন কোন কলাম দেখাবেন/এক্সপোর্ট করবেন)
- Quick clean: **Trim Cells**, **Drop Empty Rows**
- Export: **CSV** বা **JSON**
- Demo data বাটন

## কিভাবে চালাবেন
এই ZIP আনজিপ করে `index.html` ব্রাউজারে ওপেন করলেই চলবে। কোনো ইনস্টল দরকার নেই।

> টিপ: পরে চাইলে GitHub Pages, Netlify, Vercel ইত্যাদিতে হোস্ট করলে অনলাইনে শেয়ার করা যাবে।

## ফাইল কাঠামো
```
/ (root)
├─ index.html        # UI
├─ README.md         # এই নির্দেশিকা
└─ assets/
   ├─ styles.css     # মিনিমাল ডার্ক থিম
   ├─ csv.js         # ছোট্ট CSV লাইব্রেরি (quotes+delimiter handle করে)
   └─ app.js         # অ্যাপ লজিক
```

## লাইসেন্স
MIT — ব্যবসায়িক ব্যবহার করা যাবে।
