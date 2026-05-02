# 📚 Library Management System — Web Edition

A fully functional browser-based Library Management System built with
vanilla HTML, CSS, and JavaScript. No server, no dependencies, no build step.

## 📁 Folder Structure

```
library_html/
├── index.html          ← Main app (open this in a browser)
├── css/
│   └── style.css       ← Design system, layout, components
├── js/
│   ├── core.js         ← DB layer (localStorage), routing, clock, toast
│   ├── books.js        ← Books CRUD logic
│   └── app.js          ← Members, Issue/Return, Loans, Dashboard
└── README.md
```

## 🚀 How to Run

Simply open `index.html` in any modern browser — Chrome, Firefox, Edge, Safari.

No installation, no server, no npm install required.

## ✨ Features

| Section        | Features                                                              |
|----------------|-----------------------------------------------------------------------|
| Dashboard      | Live stats (books, available, members, loans), recent additions, overdue list |
| Books          | Add / edit / remove books, live search by title/author/genre/ISBN     |
| Members        | Register / remove members, see active loan count                      |
| Issue/Return   | Dropdown-based issue with configurable due date; one-click return     |
| Active Loans   | All outstanding loans, overdue highlighting, quick-return button      |

## 💾 Data Storage

All data is stored in **localStorage** — it persists across browser sessions
on the same device. The app seeds 8 sample books and 3 members on first load.

## 🎨 Design

- **Font**: DM Serif Display (headings) + JetBrains Mono (body)
- **Theme**: Warm editorial — cream/paper background, ink dark sidebar, gold accents
- **Responsive**: Sidebar collapses to icons on narrow screens
