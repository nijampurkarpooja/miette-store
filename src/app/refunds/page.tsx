import type { Metadata } from "next";
import {
  PolicyBand,
  PolicyCard,
  PolicyList,
  PolicyPage,
  StampCard,
} from "@/components/policy-page";
import { store } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds and cancellation · Miette",
  description:
    "How to make a Cancellation for a Miette Booking, and when it is refunded in full.",
};

const rules = [
  {
    when: "48+ hours before the Session",
    outcome: "Full 100% refund",
    note: "Back to your original payment method.",
    whenStyle: "text-primary",
  },
  {
    when: "Inside 48 hours",
    outcome: "No refund",
    note: "Materials and Seats are already prepped, though you can always pass your Seat to a friend.",
    whenStyle: "text-secondary",
  },
];

const situations = [
  {
    label: "If Miette cancels",
    title: "Immediate full refund or free reschedule",
    text: "If a host falls ill or a press or kiln issue forces us to cancel a Session, you receive a full refund, or priority transfer to the next date, whichever you prefer.",
  },
  {
    label: "Late arrivals",
    title: "15-minute grace window",
    text: "Doors open 15 minutes before the start time for chai and settling in. If Pune traffic catches you, message us so we can hold your bench. Missed Sessions without notice are non-refundable.",
  },
  {
    label: "Shop objects",
    title: "7-day in-store exchange",
    text: `Unused stationery and craft supplies bought at ${store.street} can be exchanged within 7 days with your receipt. Handmade ceramics and custom riso prints are final sale unless damaged.`,
  },
];

export default function RefundsPage() {
  return (
    <PolicyPage
      chip="Refunds and cancellation"
      folio="Demo content · Workshop and Session terms"
      title={
        <>
          Plans change,{" "}
          <em className="font-normal text-secondary italic">
            tables fill slowly.
          </em>
        </>
      }
      intro="Every Miette Session is small, and our hosts prep clay, paper stock, ink drums and chai specifically for the people booked. Our 48-hour window keeps Cancellations simple and fair for everyone at the table."
      aside={
        <StampCard
          label="The 48-hour rule"
          tag="Clear and simple"
          tilt="-rotate-1"
        >
          <div className="flex flex-col gap-step-md">
            {rules.map((rule) => (
              <div
                key={rule.when}
                className="flex flex-col gap-step-xs border-2 border-primary bg-surface-container-lowest p-step-md"
              >
                <span
                  className={`font-bold font-mono text-label-sm uppercase ${rule.whenStyle}`}
                >
                  {rule.when}
                </span>
                <p className="font-bold text-title-md">{rule.outcome}</p>
                <p className="text-body-sm text-on-surface-variant">
                  {rule.note}
                </p>
              </div>
            ))}
          </div>
        </StampCard>
      }
      ask={{
        heading: "Need to cancel or transfer?",
        text: `Use the private manage link in your Booking email, or write to us with your name and Session date and we'll sort it out right away. Desk hours: ${store.hours}.`,
      }}
      related={{
        href: "/privacy",
        label: "Read privacy policy",
        heading: "Wondering what we keep?",
        text: "See what Miette collects when you book, and when it is deleted.",
      }}
    >
      <PolicyBand
        heading="How Cancellations and Seat transfers work"
        intro="Whether you need to cancel early or send a friend in your place, here is what happens step by step."
        columns="md:grid-cols-3"
      >
        <PolicyCard
          label="01 · 48 hours or more"
          tag="Refund"
          title="Full refund, no fee"
          footer="Use your manage link to cancel"
        >
          <p>
            A Cancellation made at least 48 hours before the Session starts is
            refunded in full, to your original payment method. Use the private
            manage link in your Booking email.
          </p>
        </PolicyCard>
        <PolicyCard
          label="02 · Inside 48 hours"
          tag="No refund"
          title="No cash or card refund"
          footer="Applies to every paid Booking"
        >
          <p>
            Inside 48 hours there is no refund, because we have already prepared
            the materials and turned away waitlist Guests.
          </p>
        </PolicyCard>
        <PolicyCard
          label="03 · Pass your Seat"
          tag="Free"
          title="Send a friend anytime"
          footer="Free name transfer up to start time"
        >
          <p>
            Inside 48 hours, you are always welcome to transfer your Seat to a
            friend at no extra cost. Just reply to your Booking email with their
            name before the Session begins.
          </p>
        </PolicyCard>
      </PolicyBand>
      <PolicyList heading="Other situations at the studio" items={situations} />
    </PolicyPage>
  );
}
