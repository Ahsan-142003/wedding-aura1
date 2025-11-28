import React from 'react';
import styles from './TermsAndPolicy.module.css';

const TermsAndPolicy = () => {
    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Vendor Terms and Privacy Policy</h1>
                
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Introduction</h2>
                    <p>
                        Welcome to Wedding Aura. By registering as a vendor on our platform, you agree to comply with and be bound by the following terms and conditions. Please review them carefully.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Vendor Rules and Responsibilities</h2>
                    <ul>
                        <li><strong>Product and Service Accuracy:</strong> You must provide accurate and complete information about your products and services. Misleading descriptions, images, or pricing are strictly prohibited.</li>
                        <li><strong>Order Fulfillment:</strong> You are responsible for fulfilling all orders in a timely and professional manner. Sending incorrect, damaged, or incomplete items is a violation of our policy.</li>
                        <li><strong>No Fraudulent Activities:</strong> All forms of fraud are strictly forbidden. This includes, but is not limited to, creating fake accounts, posting fake reviews, manipulating prices, or engaging in any deceptive practices.</li>
                        <li><strong>Customer Communication:</strong> You must maintain professional and respectful communication with customers. Any form of harassment or abuse will not be tolerated.</li>
                        <li><strong>Compliance with Laws:</strong> You must comply with all local and national laws regarding your products, services, and business operations.</li>
                    </ul>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Consequences of Violations</h2>
                    <p>
                        Failure to comply with these terms may result in one or more of the following actions:
                    </p>
                    <ul>
                        <li>Official warning.</li>
                        <li>Temporary suspension of your vendor account.</li>
                        <li>Permanent deactivation of your vendor account.</li>
                        <li>Forfeiture of any pending payments.</li>
                        <li>Legal action, if necessary.</li>
                    </ul>
                    <p>
                        Wedding Aura reserves the right to investigate any suspected violations. We will make the final decision on any actions to be taken.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Privacy Policy</h2>
                    <p>
                        We collect information you provide during registration and in the course of your activities on the platform. This includes your name, contact information, and business details.
                    </p>
                    <p>
                        This information is used to manage your account, facilitate transactions, and communicate with you. We do not sell your personal data to third parties.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Changes to Terms</h2>
                    <p>
                        Wedding Aura reserves the right to update these terms at any time. We will notify you of any significant changes. Continued use of the platform after such changes constitutes your acceptance of the new terms.
                    </p>
                </section>
            </div>
        </div>
    );
};

export default TermsAndPolicy;
