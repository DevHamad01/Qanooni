#  Qanooni — AI Legal Assistant for Pakistan

### Angular Migration of Qanooni

Lawyer.ai is the Angular implementation of the Qanooni platform, an AI-powered legal assistant designed to help Pakistani citizens understand laws, legal rights, legal procedures, and connect with legal resources through a modern and accessible interface.

The project is being developed as a feature-complete Angular migration while preserving the original user experience, design language, workflows, and business functionality.

---

##  Features

## AI Legal Assistant

* Multi-language legal consultation
* Urdu, Roman Urdu, and English support
* Context-aware legal responses
* Markdown rendering
* Real-time chat experience

###  Document Analysis

* Upload legal documents
* AI-powered summaries
* Key clause extraction
* Rights and obligations analysis
* Risk and red-flag detection

###  Law Library

* Pakistani laws reference
* Search and filtering
* Categorized legal content
* Easy-to-understand explanations

###  Lawyer Directory

* Search lawyers by specialization
* City-based filtering
* Lawyer profiles
* Consultation information

---

# Architecture

The application follows modern Angular architecture principles:

* Standalone Components
* Feature-Based Structure
* Angular Signals
* RxJS State Management
* Reactive Forms
* Route Guards
* Lazy Loading
* Service-Oriented Business Logic

---

#  Tech Stack

### Framework

* Angular 20+
* TypeScript

### UI & Styling

* TailwindCSS
* PrimeNG
* Angular CDK
* Lucide Icons

### State Management

* RxJS
* Angular Signals

### Forms & Validation

* Angular Reactive Forms
* Zod Validation

### Networking

* Angular HttpClient

### Markdown Rendering

* ngx-markdown

---

# 📁 Project Structure

```text
src/
│
├── app/
│   ├── core/
│   │   ├── guards/
│   │   ├── services/
│   │   └── interceptors/
│   │
│   ├── layouts/
│   │   ├── navbar/
│   │   └── footer/
│   │
│   ├── shared/
│   │   ├── components/
│   │   ├── directives/
│   │   └── pipes/
│   │
│   ├── features/
│   │   ├── home/
│   │   ├── chat/
│   │   ├── documents/
│   │   ├── laws/
│   │   └── lawyers/
│   │
│   ├── app.routes.ts
│   └── app.component.ts
│
├── assets/
├── environments/
└── styles.scss
```

---

#  Routes

| Route    | Description       |
| -------- | ----------------- |
| /        | Landing Page      |
| /chat    | AI Legal Chat     |
| /scan    | Document Analysis |
| /laws    | Law Library       |
| /lawyers | Lawyer Directory  |

---

#  Getting Started

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
ng serve
```

Application will be available at:

```text
http://localhost:4200
```

### Production Build

```bash
ng build
```

---

#  UI Philosophy

The goal of this Angular implementation is to maintain visual parity with the original Qanooni platform.

Design principles:

* Clean legal-tech aesthetic
* Fully responsive layouts
* Accessible components
* Smooth animations
* Tailwind-first styling
* Consistent spacing and typography

---

#  Security

* Route Guards
* Authentication Services
* Secure API Communication
* Input Validation
* File Validation
* Error Handling

---

#  Multi-Language Support

Supported Languages:

* English
* Urdu
* Roman Urdu

The AI assistant automatically adapts responses based on the user's language.

---



# 📄 License

Private/Internal Project

---

Ye README GitHub par React wali README se kaafi zyada professional lagegi kyunki ye **Angular project ko represent karti hai**, na ke purane React implementation ko.
