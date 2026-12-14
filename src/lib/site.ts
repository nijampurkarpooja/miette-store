export const chapters = [
  { number: "01", label: "Our World", href: "/our-world" },
  { number: "02", label: "Shop", href: "/shop" },
  { number: "03", label: "Experiences", href: "/experiences" },
  { number: "04", label: "Little Moments", href: "/little-moments" },
  { number: "05", label: "Visit Us", href: "/visit-us" },
];

const street = "12 Paperflower Lane";
const area = "Erandwane";
const locality = `${area}, Pune`;
const openDays = "Tue–Sun";
const openingTimes = "10 AM–7 PM";

export const store = {
  street,
  area,
  locality,
  openDays,
  openingTimes,
  address: `${street}, Off Prabhat Road, ${locality} 411004`,
  hours: `${openDays} ${openingTimes} IST`,
  tagline: "A lovely kind of mess",
  founder: "Ira Vaidya",
  email: "hello@miette-pune.example",
};

export function currentState(
  pathname: string,
  href: string,
): "page" | "true" | undefined {
  if (pathname === href) return "page";
  if (pathname.startsWith(`${href}/`)) return "true";
  return undefined;
}
