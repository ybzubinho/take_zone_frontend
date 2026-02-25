import React, { useState } from 'react';
import './Faq.css';
import Header from '../../components/Header/Header';

const FAQ = () => {
    const [activeIndex, setActiveIndex] = useState(null);

    const faqData = [
        {
            question: "What is TakeZone?",
            answer: "TakeZone is a powerful comparison platform that allows users to create detailed side-by-side comparisons of products, services, or any items they want to analyze."
        },
        {
            question: "How do I create a comparison?",
            answer: "Creating a comparison is simple! Just click the 'Create' button in the navigation bar, input the items you want to compare, add their features and specifications, and you're done!"
        },
        {
            question: "Can I share my comparisons with others?",
            answer: "Yes! Every comparison you create can be shared via a unique link. You can share it through email, social media, or any other platform."
        },
        {
            question: "Is TakeZone free to use?",
            answer: "Yes, TakeZone is completely free to use. You can create and share as many comparisons as you like without any cost."
        },
        {
            question: "Can I edit my comparisons after creating them?",
            answer: "Yes, you can edit your comparisons at any time. Simply open the comparison and click the edit button to make your changes."
        },
        {
            question: "How do I save my comparisons?",
            answer: "Your comparisons are automatically saved as you create them. You can access them anytime from your dashboard."
        }
    ];

    const toggleAccordion = (index) => {
        setActiveIndex(activeIndex === index ? null : index);
    };

    return (
        <>
            <Header />
            <div className="faq-container">
                <div className="faq-content">
                    <h1>Frequently Asked Questions</h1>

                    <div className="faq-list">
                        {faqData.map((faq, index) => (
                            <div
                                key={index}
                                className={`faq-item ${activeIndex === index ? 'active' : ''}`}
                            >
                                <div
                                    className="faq-question"
                                    onClick={() => toggleAccordion(index)}
                                >
                                    <h3>{faq.question}</h3>
                                    <span className="faq-icon">{activeIndex === index ? '−' : '+'}</span>
                                </div>
                                <div className="faq-answer">
                                    <p>{faq.answer}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="faq-contact">
                        <h2>Still have questions?</h2>
                        <p>Contact our support team and we'll be happy to help!</p>
                        <button className="contact-button">Contact Support</button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default FAQ;