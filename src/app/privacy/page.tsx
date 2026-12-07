import type { Metadata } from "next";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in";
const APP_NAME = "ZyniVerse";
const CONTACT_EMAIL = "gupta.parth2857@gmail.com";
const ANDROID_PACKAGE = "app.zyniverse.mobile";

export const metadata: Metadata = {
  title: "Privacy Policy - ZyniVerse",
  description:
    "Privacy Policy for ZyniVerse. Explains data collection, use, storage, sharing, deletion, and how ZyniVerse handles Google Sign-In / Google user data in compliance with Google API Services User Data Policy.",
  alternates: { canonical: `${BASE_URL}/privacy` },
  robots: { index: true, follow: true },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <nav className="mb-6 flex items-center gap-2 text-xs text-[var(--color-mute)]">
        <Link href="/" className="hover:text-[var(--color-cyan)] transition-colors">Home</Link>
        <span>/</span>
        <span className="text-[var(--color-ink)]">Privacy Policy</span>
      </nav>

      <h1 className="font-display text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-[var(--color-mute)]">Last updated: December 5, 2026</p>
      <p className="mt-3 text-sm leading-relaxed text-[var(--color-mute)]">
        This Privacy Policy describes how <span className="text-white">{APP_NAME}</span> collects, uses, stores, shares, and deletes user data.
      </p>

      <div className="mt-10 space-y-8 text-sm leading-relaxed text-[var(--color-mute)]">
        <Section title="1. Introduction">
          <p>
            This Privacy Policy applies to the <span className="text-white">{APP_NAME}</span> website (
            <a href={BASE_URL} className="text-[var(--color-cyan)] hover:underline">{BASE_URL}</a>) and the
            <span className="text-white"> {APP_NAME} Android app</span> (package name: <span className="text-white">{ANDROID_PACKAGE}</span>).
          </p>
          <p>
            {APP_NAME} is an anime and manga discovery, tracking, and community service. Users can browse anime/manga information, create accounts, maintain watchlists, post content, and sign in using Google Sign-In.
          </p>
          <p>Contact for privacy questions: <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-cyan)] hover:underline">{CONTACT_EMAIL}</a>.</p>
        </Section>

        <Section title="2. Information we collect">
          <p>We collect the following information when you use {APP_NAME}:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li><span className="text-white">Account information:</span> email address, username, password (stored only as a secure hash, never plain text), and profile information you provide (such as display name, avatar, bio).</li>
            <li><span className="text-white">Google Sign-In information:</span> if you choose Google Sign-In, we receive the Google account information described in Section 5 below.</li>
            <li><span className="text-white">User content:</span> watchlist and tracking data, favorites, reviews, comments, posts, messages, and feedback you submit.</li>
            <li><span className="text-white">Device and usage data:</span> IP address, device type, operating system, browser/app version, approximate location/country, log data, pages/screens viewed, and timestamps for security, debugging, and service operation.</li>
            <li><span className="text-white">Cookies/local storage:</span> session/login cookies and local storage used to keep you signed in, remember settings, and protect the service.</li>
          </ul>
        </Section>

        <Section title="3. How we use information">
          <p>We use collected information to:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Create and manage your {APP_NAME} account.</li>
            <li>Authenticate users and provide secure account access.</li>
            <li>Display profile information inside {APP_NAME} (such as username, name, and profile picture).</li>
            <li>Provide features including anime/manga discovery, watchlists, tracking, community posts, comments, and notifications.</li>
            <li>Respond to support and privacy requests.</li>
            <li>Detect fraud/abuse, secure accounts, debug errors, and improve reliability.</li>
          </ul>
          <p>We do not use Google user data for targeted advertising, sell it to data brokers, or use it to train artificial intelligence or machine learning models.</p>
        </Section>

        <Section title="4. Cookies and advertising">
          <p>{APP_NAME} uses essential cookies/local storage for login sessions, security, and preferences. Where enabled, analytics or advertising technologies may be used to operate and support the service. You can control cookies through your browser/device settings, but some features may not work properly without them.</p>
        </Section>

        <Section title="5. Google Account Data and Google API Services">
          <p><span className="text-white">Google Sign-In and Data Access</span></p>
          <p>
            {APP_NAME} allows users to sign in or create an account using Google Sign-In. When a user chooses this option, we may receive the following information from Google, depending on the permissions granted:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li><span className="text-white">Name:</span> to identify and personalize the user&apos;s account.</li>
            <li><span className="text-white">Email Address:</span> to create or associate the user&apos;s {APP_NAME} account and support account authentication.</li>
            <li><span className="text-white">Profile Picture:</span> to display the user&apos;s profile image within {APP_NAME}.</li>
            <li><span className="text-white">Google Account Identifier / basic profile information:</span> to securely identify and associate the user&apos;s Google account with their {APP_NAME} account.</li>
          </ul>
          <p>We only request the Google account information necessary to provide the sign-in and account-related features that users choose to use. {APP_NAME} does not access Gmail, Google Drive, contacts, calendar, photos, or other Google data.</p>

          <p className="pt-2"><span className="text-white">How We Use Google User Data</span></p>
          <p>Information received through Google Sign-In is used exclusively to:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Authenticate users and provide secure account access.</li>
            <li>Create or associate a {APP_NAME} user account.</li>
            <li>Display account information, such as the user&apos;s name and profile picture.</li>
            <li>Maintain user sessions and account-related functionality.</li>
            <li>Provide and improve user-facing features of {APP_NAME}.</li>
          </ul>
          <p>We do not use Google user data for targeted advertising, sell it to data brokers, or use it to train artificial intelligence or machine learning models.</p>

          <p className="pt-2"><span className="text-white">Storage and Security of Google User Data</span></p>
          <p>Information received through Google Sign-In may be stored in our application database and processed by the infrastructure and authentication providers required to operate {APP_NAME}.</p>
          <p>We apply reasonable technical and organizational security measures to protect user information against unauthorized access, alteration, disclosure, or destruction. Access to user information is restricted to what is necessary to operate and maintain the service.</p>

          <p className="pt-2"><span className="text-white">Sharing of Google User Data</span></p>
          <p>We do not sell Google user data or share it with advertisers or data brokers.</p>
          <p>We may disclose the minimum information necessary to trusted service providers that support our authentication, hosting, database, and application infrastructure. These providers may process information only as necessary to provide their services to {APP_NAME}.</p>
          <p>We may also disclose information when required by applicable law or to protect the rights and security of our users and services.</p>

          <p className="pt-2"><span className="text-white">Data Retention and Deletion</span></p>
          <p>We retain Google account information only for as long as necessary to provide {APP_NAME} account services and fulfill the purposes described in this policy.</p>
          <p>
            Users may request deletion of their {APP_NAME} accounts and associated personal information by contacting us at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-cyan)] hover:underline">{CONTACT_EMAIL}</a>.
          </p>
          <p>Upon receiving a verified deletion request, we will delete the associated personal information from our active systems, except where retention is required by applicable law or for legitimate security purposes.</p>
          <p>Deleting a {APP_NAME} account does not automatically delete the user&apos;s Google account. Users can also revoke {APP_NAME}&apos;s access from their Google Account permissions page: <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="text-[var(--color-cyan)] hover:underline">https://myaccount.google.com/permissions</a>.</p>

          <p className="pt-2"><span className="text-white">Google API Services User Data Policy</span></p>
          <p>
            {APP_NAME}&apos;s use and transfer of information received from Google APIs will adhere to the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-[var(--color-cyan)] hover:underline">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
        </Section>

        <Section title="6. Third-party services">
          <p>{APP_NAME} may use trusted third-party services for authentication, hosting, database, analytics, and infrastructure needed to operate the service. These providers process data only as needed to provide their services to {APP_NAME} and are expected to protect it appropriately.</p>
        </Section>

        <Section title="7. Data sharing and disclosure">
          <p>We do not sell personal data. We may disclose limited information to service providers, when required by law, or to protect the rights, safety, and security of users and {APP_NAME}.</p>
        </Section>

        <Section title="8. Data retention and security">
          <p>We retain personal data only as long as necessary for the purposes described in this policy. We use reasonable safeguards such as HTTPS/TLS in transit, hashed passwords, access controls, and monitoring.</p>
        </Section>

        <Section title="9. User rights and choices">
          <p>You may request access, correction, or deletion of your personal data by contacting <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-cyan)] hover:underline">{CONTACT_EMAIL}</a>. You may also choose not to use Google Sign-In where another sign-in method is available.</p>
        </Section>

        <Section title="10. Children’s privacy">
          <p>{APP_NAME} is not intended for children under 13. If you believe a child has provided personal data, contact us at {CONTACT_EMAIL} and we will take appropriate steps to delete it.</p>
        </Section>

        <Section title="11. Changes to this policy and contact">
          <p>We may update this Privacy Policy from time to time. When we do, we will update the “Last updated” date on this page.</p>
          <p>For privacy questions or requests, contact: <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-cyan)] hover:underline">{CONTACT_EMAIL}</a>. Website: <a href={BASE_URL} className="text-[var(--color-cyan)] hover:underline">{BASE_URL}</a>.</p>
        </Section>
      </div>
    </div>
  );
}
