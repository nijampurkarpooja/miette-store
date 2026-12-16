import type { Metadata } from "next";
import {
  PolicyBand,
  PolicyCard,
  PolicyPage,
  PolicyTable,
  StampCard,
} from "@/components/policy-page";

export const metadata: Metadata = {
  title: "Privacy · Miette",
  description:
    "What Miette collects when you book, join a waitlist, send a Postcard or join the Zine Dispatch, and when it is deleted.",
};

const glance = [
  "We only collect what is needed to hold your workshop Seat, answer a Postcard, or send the Zine Dispatch.",
  "We never sell, rent, or trade Guest lists or email addresses to advertisers or third-party brokers.",
  "You can ask to view, update, or delete your record at any time with one short email.",
];

const retention: [string, string, string][] = [
  [
    "Booking details",
    "90 days",
    "Name, email and phone are deleted 90 days after your Session.",
  ],
  [
    "Unpaid Holds",
    "2 to 3 days",
    "If you don't finish paying, your name, email and phone are deleted in the first daily clean-up at least 2 days after your Hold ends.",
  ],
  [
    "Waitlist Entry",
    "Until the waitlist closes",
    "Deleted when that Session's waitlist closes.",
  ],
  [
    "Form and payment limits",
    "About a day",
    "We count tries per hour using hashed copies of your IP address and email. They are deleted in the next daily clean-up after that hour ends.",
  ],
  ["Postcards", "90 days", "The stored copy is deleted after 90 days."],
  [
    "Zine Dispatch subscribers",
    "Until you unsubscribe",
    "Removed as soon as you click unsubscribe or email us.",
  ],
  [
    "Payment records",
    "Kept",
    "Payment records hold no name or email, and full card numbers are never stored by Miette.",
  ],
];

export default function PrivacyPage() {
  return (
    <PolicyPage
      chip="Privacy"
      folio="Demo content · Pune"
      title={
        <>
          How we look after{" "}
          <em className="font-normal text-secondary italic">your details.</em>
        </>
      }
      intro="When you book a Seat at our table, join a waitlist, or subscribe to our Zine Dispatch, you trust us with a few personal details. Here is the plain-English record of what we collect, why we need it, and exactly when we let it go."
      aside={
        <StampCard label="At a glance" tag="No ad trackers" tilt="rotate-1">
          <ul className="flex flex-col gap-step-sm text-body-md">
            {glance.map((line) => (
              <li key={line} className="flex items-start gap-step-sm">
                <span
                  aria-hidden="true"
                  className="mt-1 font-mono text-label-sm text-secondary"
                >
                  ■
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </StampCard>
      }
      ask={{
        heading: "Your choices and rights",
        text: `You can ask us at any time to send you a copy of the details we hold for you, correct an email or phone number, or delete your Booking and Zine Dispatch records.`,
      }}
      related={{
        href: "/refunds",
        label: "Read refund policy",
        heading: "Looking for workshop Cancellations?",
        text: "Read how our 48-hour refund window works before booking a Session.",
      }}
    >
      <PolicyBand
        heading="What we collect and why we ask for it"
        intro="Every field on our site has a single, practical job at the studio."
        columns="md:grid-cols-2"
      >
        <PolicyCard
          label="01 · Bookings"
          tag="Experiences"
          title="Name, email and phone"
          footer="Shared with: studio hosts and payment processor only"
        >
          <p>
            We collect your name, email and, if you choose to give it, your
            phone number. We use them to hold your Seats, confirm your Booking,
            send you its details and a private manage link, and reach you
            quickly if a host needs to reschedule.
          </p>
          <p>
            If you book, these details are deleted 90 days after the Session. If
            you don't finish paying, they are deleted 2 to 3 days after your
            Hold ends. Payment records stay, and hold no name or email.
          </p>
        </PolicyCard>
        <PolicyCard
          label="02 · Waitlist Entries"
          tag="Full Sessions"
          title="Name, email and Seat count"
          footer="Deleted when the waitlist closes"
        >
          <p>
            We collect your name, email and the number of Seats you want, to
            offer you a Seat if one comes free. These are deleted when that
            Session's waitlist closes.
          </p>
        </PolicyCard>
        <PolicyCard
          label="03 · Zine Dispatch"
          tag="Optional"
          title="Email address only"
          footer="Opt-in only · zero third-party marketing"
        >
          <p>
            We collect your email when you join, and use it to send you a
            confirmation link and then the studio calendar, kiln batch notes and
            new workshop dates. Unsubscribing deletes the record.
          </p>
        </PolicyCard>
        <PolicyCard
          label="04 · Postcards"
          tag="Visit us"
          title="Your message and topic"
          footer="Handled directly by our Erandwane desk"
        >
          <p>
            When you leave a note about a group table, an accessibility question
            or a private event, we collect your message and the topic you pick.
            It is stored and emailed to Miette, and the stored copy is deleted
            after 90 days.
          </p>
        </PolicyCard>
        <PolicyCard
          label="05 · Abuse protection"
          tag="Forms and payments"
          title="IP address and email"
          footer="Here, used only to limit tries and Seats"
        >
          <p>
            We use your IP address to limit form and payment tries. We use your
            email to limit form tries and to count the Seats you hold or book
            for each Session. This makes it harder for one person to fill a
            Session or flood the desk.
          </p>
        </PolicyCard>
        <PolicyCard
          label="06 · Payments and browser storage"
          tag="Functional"
          title="No advertising cookies or trackers"
          footer="Razorpay test mode · no real money moves"
        >
          <p>
            Payments are made through Razorpay in test mode. This is a demo, so
            no real money moves.
          </p>
          <p>
            We use lightweight browser storage only to keep your form entries
            intact while you browse. We do not run cross-site retargeting or
            analytics profiles.
          </p>
        </PolicyCard>
      </PolicyBand>
      <PolicyTable
        heading="Retention periods"
        intro="We don't keep Guest information indefinitely. Once a record has served its purpose, it is cleared on the schedule below."
        head={["Record type", "Retention", "What happens next"]}
        rows={retention}
      />
    </PolicyPage>
  );
}
