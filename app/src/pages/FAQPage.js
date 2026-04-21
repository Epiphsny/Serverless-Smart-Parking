import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./FAQPage.css";

const FAQS = [
  {
    q: "What is Park Pro?",
    a: "ParkPro is a smart parking management app that helps you search for parking lots and manage reservations.",
  },
  {
    q: "How do I search for parking lots?",
    a: "You’ll be able to use the search bar and filters on the dashboard.",
  },
  {
    q: "How do reservations work?",
    a: "You’ll be able to select a lot, and confirm a reservation. Upcoming reservations will show on your dashboard.",
  },
  {
    q: "Can I save favorite parking lots?",
    a: "Yes, saved lots will appear in your Saved Parking Lots section on the dashboard.",
  },
];

function FAQItem({ q, a, isOpen, onToggle }) {
  return (
    <button className="faqItem" onClick={onToggle} type="button">
      <div className="faqItem__top">
        <span className="faqItem__q">{q}</span>
        <span className={`faqItem__chev ${isOpen ? "open" : ""}`}>⌄</span>
      </div>

      {isOpen && <div className="faqItem__a">{a}</div>}
    </button>
  );
}

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="faqPage">
      <div className="faqCard">
        <div className="faqHeader">
          <h1>FAQ</h1>
          <p className="muted">
            Quick answers for Park Pro.
          </p>
        </div>

        <div className="faqList">
          {FAQS.map((item, i) => (
            <FAQItem
              key={item.q}
              q={item.q}
              a={item.a}
              isOpen={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
            />
          ))}
        </div>

        <div className="faqActions">
          <Link className="faqBack" to="/home">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
