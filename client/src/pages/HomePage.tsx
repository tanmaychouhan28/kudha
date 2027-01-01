import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { ScrapCategory } from '../types';
import { useAuth } from '../context/AuthContext';
import { Reveal } from '../components/common/Reveal';
import {
  ArrowRight,
  Newspaper,
  BookOpen,
  BookMarked,
  Package,
  Milk,
  Container,
  Wrench,
  Recycle,
  Cpu,
  ShoppingBag,
  Camera,
  Search,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  MessageCircle,
  IndianRupee,
  ChevronDown,
  Star,
} from 'lucide-react';

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  NEWSPAPER: <Newspaper className="w-5 h-5" />,
  BOOKS: <BookOpen className="w-5 h-5" />,
  OLD_BOOKS: <BookOpen className="w-5 h-5" />,
  MAGAZINES: <BookMarked className="w-5 h-5" />,
  CARDBOARD: <Package className="w-5 h-5" />,
  PLASTIC_BOTTLES: <Milk className="w-5 h-5" />,
  PLASTIC_DABBA: <Container className="w-5 h-5" />,
  IRON_SCRAP: <Wrench className="w-5 h-5" />,
  ALUMINIUM: <Recycle className="w-5 h-5" />,
  OLD_ELECTRONICS: <Cpu className="w-5 h-5" />,
  OTHER_HOUSEHOLD: <ShoppingBag className="w-5 h-5" />,
};

const HOW_IT_WORKS = [
  {
    num: '1',
    icon: <Camera className="w-6 h-6" />,
    title: 'Upload Scrap',
    desc: 'Add photos of your household scrap',
  },
  {
    num: '2',
    icon: <Search className="w-6 h-6" />,
    title: 'Compare Dealers',
    desc: 'See the best prices near you',
  },
  {
    num: '3',
    icon: <CalendarCheck className="w-6 h-6" />,
    title: 'Book Pickup',
    desc: 'Choose time & confirm booking',
  },
  {
    num: '4',
    icon: <CheckCircle2 className="w-6 h-6" />,
    title: 'Get Paid',
    desc: 'Hand over scrap & receive payment',
  },
];

const WHY_KUDHA = [
  {
    icon: <IndianRupee className="w-5 h-5" />,
    title: 'Unit-clear pricing',
    desc: 'Never confuse ₹/kg with ₹/piece. Every item shows its true unit upfront.',
  },
  {
    icon: <MapPin className="w-5 h-5" />,
    title: 'Bhayandar & Mira Road',
    desc: 'Only local Raddi Walas whose service radius covers your home appear.',
  },
  {
    icon: <ShieldCheck className="w-5 h-5" />,
    title: 'Privacy protected',
    desc: 'Phone number and full address stay hidden until a dealer accepts.',
  },
  {
    icon: <MessageCircle className="w-5 h-5" />,
    title: 'Direct in-app chat',
    desc: 'Coordinate gate pass, floor, and arrival timing inside your booking.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Sneha Kulkarni',
    area: 'Mira Road East',
    quote:
      'Comparing nearby Raddi Walas in Mira Road before calling saved me from guessing rates for old books and newspapers.',
    rating: 5,
  },
  {
    name: 'Rohan Desai',
    area: 'Bhayandar West',
    quote:
      'Uploading a photo of our old toaster and plastic dabbas meant the dealer came prepared with the right cash.',
    rating: 5,
  },
  {
    name: 'Meera Iyer',
    area: 'Bhayandar East',
    quote:
      'Clear per-piece pricing for plastic containers and quick weekend scheduling made decluttering effortless.',
    rating: 4,
  },
];

const FAQS = [
  {
    q: 'Are the prices shown on KUDHA fixed?',
    a: 'No. Every Raddi Wala sets their own rates for each household category. Final weight, count, and payout are confirmed after physical inspection.',
  },
  {
    q: 'Why do some items show ₹/piece instead of ₹/kg?',
    a: 'Items like plastic dabbas and small old electronics are priced per piece rather than by weight. Keeping units separate keeps comparisons fair.',
  },
  {
    q: 'When can the dealer see my phone number and address?',
    a: 'Only after you select them and they accept your request. Before that, they only see your approximate area and distance.',
  },
  {
    q: 'Which areas are currently covered?',
    a: 'KUDHA currently serves Mira Road East (401107), Bhayandar West (401101), Bhayandar East (401105), and Mira Road West / Kashimira (401104).',
  },
];

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<ScrapCategory[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    apiRequest<{ categories: ScrapCategory[] }>('/scrap/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  return (
    <div className="bg-[#F4F1EA] text-[#1F241F] overflow-x-clip">
      {/* Hero Section */}
      <section className="relative bg-[#F4F1EA] overflow-hidden border-b border-[#CBBDA5]">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-[-18%] right-[-8%] w-[52%] h-[132%] rounded-l-[100%] bg-[#E4F0E9] pointer-events-none k-arc-breathe"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-16 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            <Reveal direction="left" className="lg:col-span-6">
              <h1 className="font-display text-[44px] sm:text-5xl lg:text-[68px] font-extrabold tracking-[-0.03em] leading-[1.04] text-[#1E2421]">
                Turn Your
                <span className="block">
                  Scrap Into <span className="text-[#227A4E] k-underline-draw">Cash.</span>
                </span>
              </h1>

              <p className="mt-5 text-[15px] sm:text-[17px] text-[#5A635E] max-w-md leading-relaxed">
                Your household scrap deserves a better price. Compare trusted scrap dealers near
                you in Bhayandar &amp; Mira Road.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {user?.role === 'DEALER' ? (
                  <Link to="/dealer/dashboard" className="k-btn-primary px-7 py-3.5 text-sm">
                    <span>Open Dealer Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link to="/sell" className="k-btn-primary px-7 py-3.5 text-sm">
                    <span>Sell Your Scrap</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <a href="#how-it-works" className="k-btn-secondary px-6 py-3.5 text-sm">
                  Explore How It Works
                </a>
              </div>

              <div className="mt-9 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {['MR', 'BW', 'BE', 'KS'].map((code, i) => (
                    <span
                      key={code}
                      className={`w-9 h-9 rounded-md border-2 border-[#F4F1EA] flex items-center justify-center text-[10px] font-extrabold shadow-sm transition-transform duration-200 hover:-translate-y-1.5 hover:rotate-3 ${
                        i === 0
                          ? 'bg-[#14452F] text-white'
                          : i === 1
                          ? 'bg-[#227A4E] text-white'
                          : i === 2
                          ? 'bg-[#E4F0E9] text-[#14452F]'
                          : 'bg-[#1E2421] text-[#E4F0E9]'
                      }`}
                    >
                      {code}
                    </span>
                  ))}
                </div>
                <span className="text-xs sm:text-sm font-medium text-[#5A635E]">
                  Serving Bhayandar &amp; Mira Road homes
                </span>
              </div>
            </Reveal>

            <Reveal direction="right" delay={140} className="lg:col-span-6 flex items-center justify-center relative">
              <div className="relative flex items-center justify-center">
                {!imgFailed ? (
                  <div className="relative">
                    <div
                      aria-hidden="true"
                      className="hidden sm:block absolute inset-0 translate-x-3 translate-y-3 border-2 border-[#14452F] rounded-md pointer-events-none"
                    />
                    <img
                      src="/images/kudha-hero-bin.jpg"
                      alt="Green recycling bin filled with household cardboard, newspapers, and plastic bottles"
                      onError={() => setImgFailed(true)}
                      className="relative w-full max-w-[500px] h-auto rounded-md border border-[#14452F]/25 bg-[#F2EFE6] object-contain k-float"
                    />
                  </div>
                ) : (
                  <div className="w-full max-w-[400px] aspect-square rounded-md bg-[#E4F0E9] border border-[#D4E7D7] flex items-center justify-center p-8 k-float">
                    <Recycle className="w-28 h-28 text-[#227A4E]" />
                  </div>
                )}

                <div className="hidden sm:flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-[#FFFFFF] border-2 border-[#14452F] shadow-[4px_4px_0px_#14452F] absolute bottom-4 -left-4">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#227A4E] k-pulse-dot shrink-0" />
                  <div className="leading-tight">
                    <p className="text-xs font-extrabold text-[#1E2421]">Fair Doorstep Rates</p>
                    <p className="text-[10px] font-medium text-[#5A635E]">Instant Cash or UPI</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* How KUDHA Works? */}
      <section
        id="how-it-works"
        className="py-16 sm:py-20 bg-[#EBE6DC] border-b border-[#D6CFC2]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E2421] tracking-tight">
              How KUDHA Works?
            </h2>
            <p className="mt-1.5 text-sm text-[#5A635E]">
              A simple 4-step process to sell your household scrap
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-4 relative">
            {HOW_IT_WORKS.map((item, idx) => (
              <Reveal key={item.num} direction="scale" delay={idx * 90}>
                <div className="relative flex flex-col items-center text-center px-3 group">
                  {idx < HOW_IT_WORKS.length - 1 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="hidden lg:block absolute top-6 -right-3 w-5 h-5 text-[#14452F]/60 k-arrow-nudge"
                    />
                  )}
                  <div className="w-16 h-16 rounded-md bg-[#FFFFFF] group-hover:bg-[#14452F] text-[#14452F] group-hover:text-white border border-[#14452F]/40 group-hover:border-[#14452F] flex items-center justify-center shadow-[3px_3px_0px_rgba(14,77,45,0.2)] group-hover:shadow-[5px_5px_0px_#1E2421] mb-4 transition-all duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-1">
                    <span className="k-icon-wiggle inline-flex">{item.icon}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#1E2421]">
                    {item.num}. {item.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#5A635E] max-w-[200px] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Household Scrap Categories */}
      <section id="categories" className="py-16 lg:py-20 bg-[#F4F1EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#227A4E]">
              Household Categories
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E2421] mt-2 tracking-tight">
              What you can sell
            </h2>
            <p className="mt-2 text-[#5A635E] text-sm sm:text-base">
              Sample rates below are illustrative — nearby dealers set their own per-kg or
              per-piece prices.
            </p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat, idx) => (
              <Reveal key={cat.id} direction="scale" delay={(idx % 5) * 55}>
                <div className="k-card-hover p-4 h-full flex flex-col justify-between group">
                  <div>
                    <div className="w-10 h-10 rounded-md bg-[#EBE6DC] group-hover:bg-[#14452F] text-[#14452F] group-hover:text-white border border-[#D6CFC2] group-hover:border-[#14452F] flex items-center justify-center mb-3.5 transition-all duration-200">
                      <span className="k-icon-wiggle inline-flex">
                        {CATEGORY_ICON_MAP[cat.code] || <Recycle className="w-5 h-5" />}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#1E2421] leading-snug">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-xs text-[#5A635E] mt-1 line-clamp-2">{cat.description}</p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E4DED3] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EBE6DC] text-[#1F241F]">
                      {cat.unitType === 'custom' ? 'Custom' : `per ${cat.unitType}`}
                    </span>
                    <span className="text-xs font-extrabold text-[#227A4E]">
                      {cat.sampleRate ? `~₹${cat.sampleRate}/${cat.unitType}` : 'Quote'}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose KUDHA */}
      <section className="py-16 lg:py-20 bg-[#EBE6DC] border-y border-[#D6CFC2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#227A4E]">
              Why KUDHA
            </p>
            <h2 className="font-display text-3xl font-extrabold text-[#1E2421] mt-2 tracking-tight">
              Simple, transparent, and local
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WHY_KUDHA.map((item, idx) => (
              <Reveal key={item.title} delay={idx * 80}>
                <div className="k-card-hover p-6 h-full group">
                  <div className="w-10 h-10 rounded-md bg-[#E4F0E9] group-hover:bg-[#14452F] text-[#227A4E] group-hover:text-white border border-[#B8D7BC] group-hover:border-[#14452F] flex items-center justify-center mb-3.5 transition-all duration-200">
                    <span className="k-icon-wiggle inline-flex">{item.icon}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#1E2421]">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-[#5A635E] leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 bg-[#F4F1EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#227A4E]">
                Feedback
              </p>
              <h2 className="font-display text-3xl font-extrabold text-[#1E2421] mt-1 tracking-tight">
                What families say
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#6B6759]">
              Illustrative sample stories
            </span>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, idx) => (
              <Reveal key={t.name} delay={idx * 90}>
                <div className="k-card-hover p-6 h-full flex flex-col justify-between group">
                  <div>
                    <div className="flex items-center gap-0.5 mb-3.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          style={{ animationDelay: `${i * 55}ms` }}
                          className={`w-4 h-4 k-star-pop ${
                            i < t.rating ? 'fill-[#D99B26] text-[#D99B26]' : 'text-[#D4CAB6]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#1F241F] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#E4DED3] flex items-center justify-between">
                    <div>
                      <p className="font-display font-bold text-sm text-[#1E2421]">{t.name}</p>
                      <p className="text-xs text-[#227A4E] font-medium">{t.area}</p>
                    </div>
                    <span className="w-8 h-8 rounded-md bg-[#E4F0E9] group-hover:bg-[#14452F] group-hover:text-white text-[#14452F] border border-[#B8D7BC] font-display font-extrabold text-xs flex items-center justify-center transition-colors duration-200">
                      {t.name.charAt(0)}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 lg:py-20 bg-[#EBE6DC] border-t border-[#D6CFC2]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-10">
            <h2 className="font-display text-3xl font-extrabold text-[#1E2421] tracking-tight">
              Frequently asked questions
            </h2>
          </Reveal>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Reveal key={faq.q} delay={idx * 50}>
                  <div className={`k-card k-accent-row overflow-hidden ${isOpen ? 'is-open border-[#14452F]' : ''}`}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F4F1EA]/60 transition-colors duration-200"
                    >
                      <span className="font-display font-bold text-sm sm:text-base text-[#1E2421]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#14452F] shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-4 text-sm text-[#5A635E] leading-relaxed border-t border-[#E4DED3] pt-3">
                          {faq.a}
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
