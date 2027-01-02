import {
  ArrowRight,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Clock,
  Truck,
  Wallet,
  PackageSearch,
  Cookie,
} from "lucide-react";
import { lazy, Suspense, useRef } from "react";
import { Link } from "react-router";
import { useProducts, useSettings } from "../../lib/queries.js";
import { ProductGrid } from "../../components/store/ProductCard.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { Spinner } from "../../components/ui/Feedback.jsx";
import heroBackground from "../../assets/hero-chocolate.webp";
import storyFallback from "../../assets/our-story.webp";
import { useLandingMotion } from "../../components/store/useLandingMotion.js";

// Mabigat ang three.js (~150 KB), kaya hiwalay itong dina-download PAGKATAPOS lumabas ang page
const ChocolateScene = lazy(() => import("../../components/store/ChocolateScene.jsx"));

// Nagbebenta ang Teveni Go ng mga piniling tsokolate (hindi sila ang gumagawa),
// kaya walang sinasabi rito na "gawa namin". Palitan kung may dagdag na kuwento.
const STORY = {
  title: "How Teveni Go began",
  body: "Teveni Go started in Rosario, Batangas with a simple idea: make it easy to get good chocolate without going far. We pick the chocolates, you pick your favorites, and we bring them to your door.",
};

const BENEFITS = [
  { icon: Cookie, label: "Handpicked chocolates" },
  { icon: Truck, label: "Delivered by our own team" },
  { icon: Wallet, label: "Pay with GCash or cash" },
];

const REASONS = [
  {
    icon: Cookie,
    title: "Handpicked selection",
    text: "A mix of chocolates for every craving, celebration, and gift.",
  },
  {
    icon: Truck,
    title: "We deliver it ourselves",
    text: "No couriers in between. Your order goes straight from us to you.",
  },
  { icon: Wallet, title: "Pay your way", text: "Cash on delivery, cash on pickup, or GCash." },
  {
    icon: PackageSearch,
    title: "Track your order",
    text: "Check your order status anytime with your order number.",
  },
];

const Hero = ({ settings }) => (
  <section className="container-page grid items-center gap-8 py-10 md:grid-cols-2 md:py-16">
    <div>
      {/* "invisible" hanggang simulan ng GSAP ang animation (tingnan ang useLandingMotion.js) */}
      <p
        data-hero="item"
        className="invisible inline-flex rounded-full border border-neutral-900 px-3 py-1 text-xs font-medium"
      >
        ★ Happiness in every box
      </p>
      <h1
        data-hero="title"
        className="invisible mt-4 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
      >
        {settings?.hero.title}
      </h1>
      <p data-hero="item" className="invisible mt-4 max-w-md text-neutral-700">
        {settings?.hero.subtitle}
      </p>
      <div data-hero="item" className="invisible mt-6 flex flex-wrap gap-3">
        <ButtonLink to="/shop" size="lg">
          Shop now
        </ButtonLink>
        <ButtonLink to="/#story" size="lg" variant="outline">
          Our story
        </ButtonLink>
      </div>
    </div>
    {/* 3D na umiikot na mga tsokolate. Igalaw ang mouse para kumiling. */}
    <div
      data-hero="visual"
      className="bg-sand-light invisible relative aspect-4/3 overflow-hidden rounded-3xl border-2 border-neutral-900"
    >
      {/* Background na larawan. Nasa likod ng 3D, kaya lumulutang ang mga tsokolate sa ibabaw nito. */}
      <img
        src={heroBackground}
        alt=""
        fetchPriority="high"
        data-hero="parallax"
        // Mas mataas nang kaunti (-top-[6%], h-[112%]) para may espasyong gumalaw sa parallax
        className="absolute inset-x-0 -top-[6%] h-[112%] w-full object-cover"
      />
      <Suspense fallback={null}>
        <ChocolateScene layout="edges" className="absolute inset-0 cursor-grab" />
      </Suspense>
    </div>
  </section>
);

// Umaandar na listahan ng mga PRODUKTO (hal. Kisses, Toblerone).
// Kapag wala pang produkto sa shop, ang tatlong benepisyo ang lalabas.
const ProductStrip = () => {
  const { data: products } = useProducts();

  if (!products?.length) {
    return (
      <section className="bg-brand-700 text-white">
        <div className="container-page grid gap-3 py-5 sm:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, label }) => (
            <p key={label} className="flex items-center justify-center gap-2 text-sm font-medium">
              <Icon className="size-5" aria-hidden /> {label}
            </p>
          ))}
        </div>
      </section>
    );
  }

  // Ulitin ang listahan hanggang sapat ang haba para mapuno ang malapad na screen
  const repeated = Array.from({ length: Math.ceil(10 / products.length) }, () => products).flat();
  const item = (product, i, hidden) => (
    <li key={`${product._id}-${i}`} className="flex shrink-0 items-center">
      <Link
        to={`/products/${product.slug}`}
        tabIndex={hidden ? -1 : undefined}
        className="flex items-center gap-3 px-6 whitespace-nowrap text-white/90 transition-colors hover:text-white sm:px-8"
      >
        {product.photos?.[0]?.url && (
          <img
            src={product.photos[0].url}
            alt=""
            loading="lazy"
            className="size-9 rounded-full bg-white object-cover ring-2 ring-white/30"
          />
        )}
        <span className="text-lg font-extrabold tracking-wide uppercase">{product.name}</span>
      </Link>
      <span className="text-white/40" aria-hidden>
        ✦
      </span>
    </li>
  );

  return (
    <section
      className="group bg-brand-700 overflow-hidden py-4 text-white"
      aria-label="Our chocolates"
    >
      <div
        className="animate-marquee flex w-max group-hover:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ "--marquee-duration": `${Math.max(repeated.length * 4, 24)}s` }}
      >
        {/* Dalawang magkaparehong kopya: kapag natapos ang una, tuloy-tuloy na pumapalit ang pangalawa */}
        <ul className="flex">{repeated.map((p, i) => item(p, i, false))}</ul>
        <ul className="flex" aria-hidden>
          {repeated.map((p, i) => item(p, i, true))}
        </ul>
      </div>
    </section>
  );
};

const BestSellers = () => {
  const best = useProducts({ bestSeller: true });
  const latest = useProducts();
  // Kapag wala pang naka-mark na best seller, ipakita ang pinakabago
  const products = (best.data?.length ? best.data : latest.data)?.slice(0, 4);

  return (
    <section data-reveal className="container-page py-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-extrabold sm:text-3xl">Best sellers</h2>
        <Link
          to="/shop"
          className="hover:text-brand-700 inline-flex items-center gap-1 text-sm font-semibold"
        >
          View all products <ArrowRight className="size-4" />
        </Link>
      </div>
      {best.isLoading || latest.isLoading ? (
        <Spinner />
      ) : products?.length ? (
        <ProductGrid products={products} />
      ) : (
        <p className="text-sm text-neutral-500">New chocolates are coming soon.</p>
      )}
    </section>
  );
};

const Contact = ({ store }) => {
  const rows = [
    {
      icon: Mail,
      label: "Email us",
      value: store?.email,
      href: store?.email && `mailto:${store.email}`,
    },
    {
      icon: Phone,
      label: "Call or message us",
      value: store?.phone,
      href: store?.phone && `tel:${store.phone}`,
    },
    { icon: MapPin, label: "Visit us", value: store?.address },
    { icon: Clock, label: "Store hours", value: store?.hours },
  ].filter((r) => r.value);

  return (
    <section id="contact" className="container-page scroll-mt-20 py-14">
      <div data-reveal className="bg-brand-700 rounded-3xl p-6 text-white sm:p-10">
        <h2 className="text-2xl font-extrabold sm:text-3xl">Let's Stay Connected</h2>
        <p className="mt-2 max-w-lg text-sm text-white/85">
          Questions about an order, a big celebration, or something special? Reach out and we'll get
          back to you.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {rows.map(({ icon: Icon, label, value, href }) => {
            const content = (
              <>
                <span className="rounded-lg bg-white/15 p-2">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-xs text-white/75">{label}</span>
                  <span className="block font-semibold break-all">{value}</span>
                </span>
              </>
            );
            return href ? (
              <a
                key={label}
                href={href}
                className="flex items-center gap-3 rounded-xl bg-white/10 p-3 hover:bg-white/20"
              >
                {content}
              </a>
            ) : (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
                {content}
              </div>
            );
          })}
        </div>
        {(store?.facebook || store?.instagram) && (
          <div className="mt-6 flex gap-3">
            {store.facebook && (
              <a
                href={store.facebook}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25"
              >
                <ExternalLink className="size-4" /> Facebook
              </a>
            )}
            {store.instagram && (
              <a
                href={store.instagram}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25"
              >
                <ExternalLink className="size-4" /> Instagram
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export const Home = () => {
  const { data: settings, isLoading } = useSettings();
  const root = useRef(null);
  useLandingMotion(root, !isLoading);

  return (
    <div ref={root}>
      <Hero settings={settings} />

      <ProductStrip />

      <BestSellers />

      <section id="story" className="scroll-mt-20 bg-white py-14">
        <div className="container-page grid items-center gap-8 md:grid-cols-2">
          {/* Ang "Main photo" sa Settings ang lalabas dito. Habang wala pa, ang pansamantalang larawan sa assets. */}
          <img
            data-reveal="image"
            src={settings?.hero.imageUrl || storyFallback}
            alt="A basket full of assorted chocolates"
            loading="lazy"
            className="aspect-4/3 w-full rounded-3xl object-cover"
          />
          <div data-reveal="stagger">
            <p className="text-brand-700 text-xs font-semibold tracking-widest">OUR STORY</p>
            <h2 className="mt-2 text-3xl font-extrabold">{STORY.title}</h2>
            <p className="mt-4 text-neutral-700">{STORY.body}</p>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 data-reveal className="text-center text-2xl font-extrabold sm:text-3xl">
          Why Teveni Go
        </h2>
        <div data-reveal="stagger" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border-2 border-neutral-900 bg-white p-5">
              <span className="bg-brand-50 text-brand-700 inline-flex rounded-full p-2.5">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <Contact store={settings?.store} />
    </div>
  );
};
