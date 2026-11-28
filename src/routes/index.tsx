import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  FileChartColumn,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  MessageCircle,
  MessagesSquare,
  MonitorSmartphone,
  Phone,
  Presentation,
  School,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

const registerSearch = { mode: "register" } as const;
const whatsappNumber = "254718757621";
const whatsappLink = `https://wa.me/${whatsappNumber}`;

const navItems = [
  { label: "Features", href: "#features" },
  { label: "Modules", href: "#modules" },
  { label: "Pricing", href: "#pricing" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
] as const;

const faqs = [
  {
    question: "What is smartschool?",
    answer:
      "smartschool is a complete school management platform for learner records, staff, classes, attendance, assessments, fees, timetables and communication.",
  },
  {
    question: "Is smartschool suitable for primary and secondary schools?",
    answer:
      "Yes. smartschool is designed for Kenyan primary and secondary schools, including CBC/CBE workflows, grading and school administration.",
  },
  {
    question: "Can we manage fees and payments on the platform?",
    answer:
      "Yes. Schools can set up fee structures, generate invoices, record payments, view finance statements and produce financial reports.",
  },
  {
    question: "Can parents receive updates about their children?",
    answer:
      "smartschool supports parent communication and reporting workflows, helping schools share attendance, academic progress and other relevant school updates.",
  },
  {
    question: "How do we get started?",
    answer:
      "Use the contact form below or call one of our team numbers. We will discuss your school requirements and guide you through setup and onboarding.",
  },
  {
    question: "Does smartschool support multiple campuses or branches?",
    answer:
      "The platform includes school and role-based administration tools. Contact our team to discuss the best setup for your schools or campuses.",
  },
] as const;

const plans = [
  {
    id: "starter",
    name: "STARTER",
    summary: "The essentials to run your school with confidence.",
    monthly: 2000,
    yearly: 20000,
    students: 300,
    cta: "Get Started",
    recommended: false,
    features: [
      "Student Management",
      "Teacher Management",
      "Class & Stream Management",
      "Attendance Management",
      "Fee Management",
      "Examination & Grading",
      "Basic Academic Reports",
      "School Administration",
    ],
  },
  {
    id: "standard",
    name: "STANDARD",
    summary: "More connected tools for a growing school.",
    monthly: 4500,
    yearly: 45000,
    students: 600,
    cta: "Choose Standard",
    recommended: true,
    features: [
      "Everything in Starter",
      "Advanced Fee Management",
      "Timetable Management",
      "Library Management",
      "Assignment Management",
      "Parent Communication",
      "SMS Notifications",
      "Advanced Academic Reports",
    ],
  },
  {
    id: "premium",
    name: "PREMIUM",
    summary: "Advanced capabilities for your whole community.",
    monthly: 8500,
    yearly: 85000,
    students: 900,
    cta: "Choose Premium",
    recommended: false,
    features: [
      "Everything in Standard",
      "Inventory Management",
      "Transport Management",
      "Hostel Management",
      "Staff Payroll",
      "Advanced Financial Analytics",
      "Custom Report Generation",
      "Priority Technical Support",
    ],
  },
] as const;

const features = [
  {
    icon: UsersRound,
    title: "Student Management",
    description:
      "Keep admissions, learner profiles, class placement and academic history together.",
  },
  {
    icon: Presentation,
    title: "Teacher Management",
    description: "Organize staff profiles, teaching assignments and role-based access.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance Tracking",
    description: "Record daily attendance and review patterns across classes and streams.",
  },
  {
    icon: ClipboardCheck,
    title: "Assessments & Grades",
    description: "Capture marks, follow assessment workflows and review learner progress.",
  },
  {
    icon: Wallet,
    title: "Fees & Payments",
    description: "Keep fee structures, invoices, payments and balances organized.",
  },
  {
    icon: CalendarDays,
    title: "Timetable Management",
    description: "Coordinate class schedules and teacher timetables in one place.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports & Analytics",
    description: "Turn school records into useful operational and academic reports.",
  },
  {
    icon: MessagesSquare,
    title: "Communication",
    description: "Share school updates and keep staff and families connected.",
  },
  {
    icon: BookOpenCheck,
    title: "CBC / CBE Support",
    description: "Support Kenyan curriculum structures, learning areas and grading workflows.",
  },
] as const;

const modules = [
  {
    title: "School Administration",
    icon: Building2,
    description:
      "Set up school details, academic years and the structure that keeps your operations organized.",
    points: ["School profile", "Academic structure", "Operational overview"],
  },
  {
    title: "Student Management",
    icon: Users,
    description:
      "Maintain learner records, admissions, class placements and key academic information.",
    points: ["Learner profiles", "Admissions", "Class placement"],
  },
  {
    title: "Teacher Management",
    icon: GraduationCap,
    description: "Manage staff profiles, teaching allocations and access to school workflows.",
    points: ["Staff records", "Teaching assignments", "Role access"],
  },
  {
    title: "Class & Stream Management",
    icon: School,
    description: "Organize grade levels, classes and streams to reflect your school's structure.",
    points: ["Grades and levels", "Classes", "Streams"],
  },
  {
    title: "Attendance",
    icon: ClipboardCheck,
    description: "Record learner attendance and review attendance information by class and date.",
    points: ["Daily registers", "Class summaries", "Attendance reports"],
  },
  {
    title: "Assessments",
    icon: BookOpen,
    description: "Coordinate assessment records, marks entry and academic review workflows.",
    points: ["Assessment setup", "Marks entry", "Academic review"],
  },
  {
    title: "CBC / CBE Grading",
    icon: FileChartColumn,
    description: "Manage grade-oriented assessment and reporting with Kenyan curriculum workflows.",
    points: ["Learning areas", "Grade workflows", "Progress records"],
  },
  {
    title: "Timetable",
    icon: CalendarDays,
    description: "Plan schedules for classes and teachers and keep school timetables accessible.",
    points: ["Class schedules", "Teacher timetables", "Schedule overview"],
  },
  {
    title: "Fees & Finance",
    icon: CreditCard,
    description:
      "Keep fee structures, invoices, payments and finance records in an organized workflow.",
    points: ["Fee structures", "Payments", "Financial records"],
  },
  {
    title: "Reports",
    icon: BarChart3,
    description: "Review school activity through practical reports and academic summaries.",
    points: ["School summaries", "Academic reports", "Operational insights"],
  },
  {
    title: "Communication",
    icon: MessageCircle,
    description:
      "Coordinate school messages and updates through the available communication tools.",
    points: ["School updates", "Messages", "Notifications"],
  },
  {
    title: "Parent Portal",
    icon: Smartphone,
    description: "Give parents and guardians access to relevant learner information where enabled.",
    points: ["Learner updates", "School communication", "Role-scoped access"],
  },
] as const;

const steps = [
  {
    number: "01",
    title: "Set Up Your School",
    description:
      "Configure school details, academic structure, classes, streams, staff and learners.",
  },
  {
    number: "02",
    title: "Manage Daily Operations",
    description: "Handle attendance, assessments, timetables, fees and communication.",
  },
  {
    number: "03",
    title: "Monitor and Improve",
    description:
      "Use reports and analytics to review school performance and make informed decisions.",
  },
] as const;

const roles = [
  {
    icon: Building2,
    title: "School Administrator",
    description: "Oversee school operations, records, staff and academic setup.",
  },
  {
    icon: BookOpen,
    title: "Teacher",
    description: "Work with assigned classes, attendance and assessment workflows.",
  },
  {
    icon: GraduationCap,
    title: "Class Teacher",
    description: "Keep class information, learner progress and daily routines in view.",
  },
  {
    icon: Wallet,
    title: "Finance Team",
    description: "Organize fee structures, payments and financial records.",
  },
  {
    icon: Users,
    title: "Parent",
    description: "Stay connected to relevant learner updates and school communication.",
  },
  {
    icon: Smartphone,
    title: "Student",
    description: "Access relevant learning information and school updates.",
  },
] as const;


const quickQuestions = [
  "What is smartschool?",
  "What features are available?",
  "How does attendance work?",
  "How do fees work?",
  "Can parents access the system?",
  "How do I contact support?",
] as const;

function assistantReply(question: string) {
  const text = question.toLowerCase();
  if (text.includes("contact") || text.includes("support") || text.includes("help")) {
    return "Contact SHANSCOTT on +254 718 757 621 or +254 116 113 375, or open WhatsApp using the support link on this page.";
  }
  if (text.includes("parent")) {
    return "Parent access can provide relevant learner updates and school communication where enabled. Permissions depend on the assigned role.";
  }
  if (text.includes("fee") || text.includes("payment") || text.includes("finance")) {
    return "The fees and finance workflows help schools organize fee structures, invoices, payments and financial records.";
  }
  if (text.includes("attendance")) {
    return "Attendance tools support daily registers and attendance review by class and date.";
  }
  if (text.includes("assessment") || text.includes("grade") || text.includes("marks")) {
    return "Assessment workflows support marks entry, academic review and CBC/CBE grading processes.";
  }
  return "smartschool brings learner and staff records, attendance, assessments, fees, timetables, reports and communication into one school management platform.";
}

async function askAssistant(question: string) {
  const endpoint = import.meta.env.VITE_AI_CHATBOT_ENDPOINT as string | undefined;
  if (!endpoint) return assistantReply(question);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!response.ok) throw new Error("Assistant endpoint unavailable");
    const data = (await response.json()) as { answer?: string };
    if (typeof data.answer === "string" && data.answer.trim()) return data.answer;
  } catch {
    return assistantReply(question);
  }

  return assistantReply(question);
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "smartschool | School Management by SHANSCOTT TECHNOLOGIES" },
      {
        name: "description",
        content:
          "Smart school management for modern schools. Manage learners, staff, attendance, assessments, fees and communication in one connected platform.",
      },
      { property: "og:title", content: "smartschool | School Management" },
      {
        property: "og:description",
        content: "Smart school management for modern schools in Kenya.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/landing/2.jpeg" },
      { name: "theme-color", content: "#0B1F3A" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeModule, setActiveModule] = useState<(typeof modules)[number]["title"]>(
    modules[0].title,
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly");
  const [conversation, setConversation] = useState<
    Array<{ id: number; role: "assistant" | "user"; text: string }>
  >([
    {
      id: 0,
      role: "assistant",
      text: "Hello! Ask me about smartschool features, school workflows or support.",
    },
  ]);
  const selectedModule = modules.find((module) => module.title === activeModule) ?? modules[0];

  const handleInquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const fields = ["name", "school", "email", "phone", "message"] as const;
    const values = fields.map(
      (field) =>
        `${field[0].toUpperCase()}${field.slice(1)}: ${String(formData.get(field) ?? "").trim()}`,
    );
    const message = `Hello SHANSCOTT TECHNOLOGIES, I would like to learn more about smartschool.\n\n${values.join("\n")}`;
    window.open(
      `${whatsappLink}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const submitAssistantQuestion = async (value: string) => {
    const question = value.trim();
    if (!question || isTyping) return;
    setConversation((current) => [...current, { id: Date.now(), role: "user", text: question }]);
    setAssistantInput("");
    setIsTyping(true);
    try {
      const answer = await askAssistant(question);
      setConversation((current) => [
        ...current,
        { id: Date.now() + 1, role: "assistant", text: answer },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="ss-site">
      <a href="#main-content" className="ss-skip-link">
        Skip to content
      </a>
      <header className="ss-header">
        <div className="ss-nav-wrap">
          <Link to="/" className="ss-brand" aria-label="smartschool home" onClick={closeMenu}>
            <span className="ss-brand-mark">
              <GraduationCap aria-hidden="true" />
            </span>
            <span className="ss-brand-type">
              <strong>smartschool</strong>
              <small>by SHANSCOTT TECHNOLOGIES</small>
            </span>
          </Link>
          <nav className="ss-desktop-nav" aria-label="Main navigation">
            <a href="#home">Home</a>
            {navItems.map((item) => (
              <a key={item.label} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ss-nav-actions">
            <Link to="/auth" className="ss-login">
              Login
            </Link>
            <Link
              to="/auth"
              search={registerSearch}
              className="ss-button ss-button-orange ss-nav-cta"
            >
              Get Started <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <button
            type="button"
            className="ss-menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-navigation" className="ss-mobile-nav" aria-label="Mobile navigation">
            <a href="#home" onClick={closeMenu}>
              Home
            </a>
            {navItems.map((item) => (
              <a key={item.label} href={item.href} onClick={closeMenu}>
                {item.label}
              </a>
            ))}
            <Link to="/auth" onClick={closeMenu}>
              Login
            </Link>
            <Link
              to="/auth"
              search={registerSearch}
              className="ss-button ss-button-orange"
              onClick={closeMenu}
            >
              Get Started <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section id="home" className="ss-hero">
          <div className="ss-hero-inner">
            <div className="ss-hero-copy">
              <p className="ss-eyebrow">
                <span className="ss-eyebrow-dot" /> KENYA'S SMART SCHOOL MANAGEMENT SOLUTION
              </p>
              <h1>
                Run Your School Smarter. <span>Manage Everything</span> in One Place.
              </h1>
              <p className="ss-hero-description">
                From learner records and attendance to assessments, fees, timetables and parent
                communication, smartschool brings your school's daily operations together in one
                secure, easy-to-use platform.
              </p>
              <div className="ss-hero-actions">
                <a className="ss-button ss-button-orange" href="#contact">
                  Book a Demo <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a className="ss-button ss-button-outline" href="#features">
                  Explore Features <ArrowDownRight size={17} aria-hidden="true" />
                </a>
              </div>
              <div className="ss-trust-note">
                <span className="ss-trust-icon">
                  <Check size={14} aria-hidden="true" />
                </span>{" "}
                Designed for primary and secondary schools in Kenya.
              </div>
            </div>
            <DashboardPreview />
          </div>
          <div className="ss-hero-foot">
            <span>Smart school management for modern schools.</span>
            <span className="ss-hero-foot-line" />
            <span>Built for Kenyan school operations</span>
          </div>
        </section>

        <section className="ss-section ss-intro">
          <div className="ss-container ss-intro-grid">
            <div className="ss-intro-image-wrap">
              <img
                src="/landing/2.jpeg"
                alt="Kenyan learners using a digital learning resource together"
                className="ss-intro-image"
                loading="lazy"
              />
              <div className="ss-image-caption">
                <span className="ss-caption-icon">
                  <School size={18} aria-hidden="true" />
                </span>
                <span>
                  <strong>One connected school community</strong>
                  <small>People, information and daily work in sync</small>
                </span>
              </div>
            </div>
            <div className="ss-intro-copy">
              <SectionLabel>INTRODUCING SMARTSCHOOL</SectionLabel>
              <h2>
                Everything Your School Needs. <span>One Connected Platform.</span>
              </h2>
              <p>
                Managing a school involves many moving parts. smartschool helps administrators,
                teachers, finance teams, parents and students work together through one organized
                digital platform.
              </p>
              <div className="ss-intro-checks">
                {[
                  "A clear view of everyday school activity",
                  "Connected academic and finance workflows",
                  "Tools for staff, families and learners",
                ].map((item) => (
                  <p key={item}>
                    <Check size={16} aria-hidden="true" />
                    {item}
                  </p>
                ))}
              </div>
              <a className="ss-text-link" href="#modules">
                Explore the platform <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section id="features" className="ss-section ss-features">
          <div className="ss-container">
            <SectionHeading
              label="TOOLS FOR THE WHOLE SCHOOL"
              title={
                <>
                  Everything you need to run <span>your school</span>
                </>
              }
              description="Bring essential administration, teaching, finance and family communication workflows into one organized platform."
            />
            <div className="ss-feature-grid">
              {features.map(({ icon: Icon, title, description }, index) => (
                <article className="ss-feature-card" key={title}>
                  <div className="ss-feature-card-top">
                    <span className="ss-feature-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="ss-icon-box">
                      <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <span className="ss-feature-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="modules" className="ss-section ss-modules">
          <div className="ss-container">
            <SectionHeading
              label="ONE PLATFORM. EVERY SCHOOL WORKFLOW."
              title={
                <>
                  One Platform. <span>Every School Workflow.</span>
                </>
              }
              description="Select a module to see the kind of work it supports. Previews are illustrative and do not display live school data."
              align="left"
              light
            />
            <div className="ss-module-layout">
              <div className="ss-module-list" role="tablist" aria-label="School management modules">
                {modules.map(({ title, icon: Icon }) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeModule === title}
                    aria-controls="module-preview"
                    id={`module-tab-${title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`}
                    key={title}
                    className={`ss-module-tab${activeModule === title ? " is-active" : ""}`}
                    onClick={() => setActiveModule(title)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{title}</span>
                    <ArrowRight size={14} className="ss-module-tab-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <div
                id="module-preview"
                key={selectedModule.title}
                className="ss-module-preview"
                role="tabpanel"
                aria-labelledby={`module-tab-${activeModule.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`}
              >
                <div className="ss-preview-copy">
                  <span className="ss-preview-overline">
                    <selectedModule.icon size={14} aria-hidden="true" /> MODULE PREVIEW
                  </span>
                  <h3>{selectedModule.title}</h3>
                  <p>{selectedModule.description}</p>
                  <ul>
                    {selectedModule.points.map((point) => (
                      <li key={point}>
                        <Check size={15} aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="ss-module-screen">
                  <div className="ss-screen-windowbar">
                    <div className="ss-screen-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </div>
                    <span>SMARTSCHOOL · SAMPLE PREVIEW</span>
                    <div className="ss-screen-avatar" aria-hidden="true">
                      AD
                    </div>
                  </div>
                  <div className="ss-screen-app">
                    <aside className="ss-screen-sidebar" aria-hidden="true">
                      <span className="ss-screen-logo">
                        <GraduationCap size={13} />
                      </span>
                      <i className="is-active" />
                      <i />
                      <i />
                      <i />
                    </aside>
                    <main className="ss-screen-main">
                      <div className="ss-screen-heading">
                        <div>
                          <span>School workspace</span>
                          <strong>{selectedModule.title}</strong>
                        </div>
                        <span className="ss-screen-action">Manage</span>
                      </div>
                      <div className="ss-screen-metrics" aria-hidden="true">
                        <div>
                          <span>Records</span>
                          <strong>248</strong>
                        </div>
                        <div>
                          <span>Active</span>
                          <strong>96%</strong>
                        </div>
                        <div>
                          <span>Updated</span>
                          <strong>Today</strong>
                        </div>
                      </div>
                      <div className="ss-screen-content-grid">
                        <div className="ss-screen-table">
                          {selectedModule.points.map((point, index) => (
                            <div key={point}>
                              <span className="ss-screen-check">
                                <Check size={11} />
                              </span>
                              <span>{point}</span>
                              <span className="ss-screen-status">
                                {index === 0 ? "Overview" : "Manage"}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="ss-screen-insights" aria-hidden="true">
                          <div className="ss-screen-insights-head">
                            <span>Activity</span>
                            <strong>84%</strong>
                          </div>
                          <div className="ss-screen-bars">
                            <i style={{ height: "42%" }} />
                            <i style={{ height: "68%" }} />
                            <i style={{ height: "55%" }} />
                            <i style={{ height: "82%" }} />
                            <i style={{ height: "72%" }} />
                            <i className="is-current" style={{ height: "94%" }} />
                          </div>
                          <div className="ss-screen-insights-foot">
                            <span>Mon</span>
                            <span>Today</span>
                          </div>
                        </div>
                      </div>
                      <span className="ss-screen-foot">
                        Illustrative interface · sample content
                      </span>
                    </main>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="ss-section ss-pricing">
          <div className="ss-container">
            <div className="ss-pricing-heading">
              <span className="ss-trial-badge">
                <Sparkles size={13} aria-hidden="true" /> 21 DAYS FREE TRIAL
              </span>
              <SectionLabel>FLEXIBLE PRICING FOR EVERY SCHOOL</SectionLabel>
              <h2>Simple, Transparent Plans That Grow With Your School.</h2>
              <p>
                Choose a subscription plan that matches your school's needs. Get access to powerful
                school management tools at an affordable price.
              </p>
              <span className="ss-pricing-trial-note">
                Start with a 21-day free trial. No payment required to get started.
              </span>
            </div>

            <div className="ss-pricing-controls">
              <div className="ss-billing-toggle" role="group" aria-label="Billing period">
                <button
                  type="button"
                  aria-pressed={billingPeriod === "monthly"}
                  className={billingPeriod === "monthly" ? "is-active" : ""}
                  onClick={() => setBillingPeriod("monthly")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={billingPeriod === "yearly"}
                  className={billingPeriod === "yearly" ? "is-active" : ""}
                  onClick={() => setBillingPeriod("yearly")}
                >
                  Yearly
                </button>
              </div>
              {billingPeriod === "yearly" && <span className="ss-saving-badge">Save 2 Months</span>}
            </div>

            <div className="ss-pricing-grid" aria-live="polite">
              {plans.map((plan) => (
                <article
                  key={plan.name}
                  className={`ss-pricing-card${plan.recommended ? " is-recommended" : ""}`}
                >
                  {plan.recommended && <span className="ss-popular-badge">MOST POPULAR</span>}
                  <div className="ss-plan-heading">
                    <span className="ss-plan-name">{plan.name}</span>
                    <p>{plan.summary}</p>
                  </div>
                  <div className="ss-plan-price">
                    <strong>
                      <span>KES</span>{" "}
                      {(billingPeriod === "monthly" ? plan.monthly : plan.yearly).toLocaleString(
                        "en-KE",
                      )}
                    </strong>
                    <span>/{billingPeriod === "monthly" ? "month" : "year"}</span>
                  </div>
                  <div className="ss-plan-limit">
                    <Users size={15} aria-hidden="true" />
                    Up to {plan.students} Students
                  </div>
                  <div className="ss-plan-divider" />
                  <p className="ss-plan-includes">What's included</p>
                  <ul className="ss-plan-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <span>
                          <Check size={12} aria-hidden="true" />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <a
                    className={`ss-button ss-plan-button${plan.recommended ? " is-recommended" : ""}`}
                    href={`/auth?mode=register&plan=${plan.id}`}
                    data-selected-plan={plan.id}
                  >
                    {plan.cta} <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>

            <div className="ss-trial-benefits">
              <div className="ss-trial-benefits-heading">
                <span className="ss-trial-icon">
                  <CalendarCheck size={19} aria-hidden="true" />
                </span>
                <div>
                  <h3>Start Your 21-Day Free Trial Today.</h3>
                  <p>Experience the tools your school needs before you subscribe.</p>
                </div>
              </div>
              <ul>
                {[
                  "Full access to your selected plan during the trial.",
                  "No payment required to begin.",
                  "Explore SmartSchool before subscribing.",
                  "Upgrade to a paid subscription whenever you are ready.",
                ].map((point) => (
                  <li key={point}>
                    <Check size={15} aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="ss-enterprise">
              <div>
                <h3>Need More Than 900 Students?</h3>
                <p>
                  We also offer customized Enterprise solutions for large schools and institutions
                  requiring higher student capacity, additional modules and tailored configurations.
                </p>
              </div>
              <a className="ss-enterprise-link" href="#contact">
                Contact Us for Enterprise Pricing <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section id="about" className="ss-section ss-benefits">
          <div className="ss-container ss-benefit-grid">
            <div className="ss-benefit-copy">
              <SectionLabel>WHY SCHOOLS CHOOSE SMARTSCHOOL</SectionLabel>
              <h2>
                Less Paperwork. Better Visibility. <span>Smarter School Operations.</span>
              </h2>
              <p>
                Give your school team a clearer way to manage everyday work—so people can spend less
                time chasing records and more time supporting learners.
              </p>
              <div className="ss-benefit-list">
                {[
                  "Simplified daily school administration",
                  "Better learner record management",
                  "Faster attendance and assessment processes",
                  "Organized fee tracking and financial records",
                  "Improved parent-school communication",
                  "Role-based access and protected information",
                  "Accessible web experience across devices",
                  "Designed around Kenyan school operations",
                ].map((benefit) => (
                  <div key={benefit}>
                    <span>
                      <Check size={14} aria-hidden="true" />
                    </span>
                    {benefit}
                  </div>
                ))}
              </div>
              <a className="ss-button ss-button-navy" href="#contact">
                Talk to our team <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <div className="ss-benefit-visual">
              <img
                src="/landing/3.jpeg"
                alt="A parent using a mobile school portal preview"
                loading="lazy"
              />
              <div className="ss-benefit-note">
                <span>
                  <Smartphone size={20} aria-hidden="true" />
                </span>
                <div>
                  <strong>School updates, wherever you are</strong>
                  <p>Responsive access for school teams and families.</p>
                </div>
              </div>
              <div className="ss-benefit-index">
                ILLUSTRATIVE MOBILE
                <br />
                PREVIEW · SAMPLE CONTENT <span>✳</span>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="ss-section ss-process">
          <div className="ss-container">
            <SectionHeading
              label="A CLEAR PATH FROM SETUP TO INSIGHT"
              title={
                <>
                  Get started. Get organized. <span>Keep moving.</span>
                </>
              }
              description="A practical workflow for bringing your school onto one connected system."
            />
            <div className="ss-steps">
              {steps.map(({ number, title, description }, index) => (
                <article className="ss-step" key={number}>
                  <div className="ss-step-top">
                    <span>{number}</span>
                    {index < steps.length - 1 && <i aria-hidden="true" />}
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ss-section ss-roles">
          <div className="ss-container">
            <SectionHeading
              label="MADE FOR YOUR SCHOOL COMMUNITY"
              title={
                <>
                  One Platform. <span>Every Role.</span>
                </>
              }
              description="Each person gets a view that fits their work. Access and permissions depend on the role assigned by the school."
              align="left"
            />
            <div className="ss-role-grid">
              {roles.map(({ icon: Icon, title, description }, index) => (
                <article className="ss-role-card" key={title}>
                  <span className="ss-role-index">0{index + 1}</span>
                  <span className="ss-role-icon">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ss-section ss-security">
          <div className="ss-container ss-security-layout">
            <div className="ss-security-copy">
              <SectionLabel light>SECURITY & RELIABILITY</SectionLabel>
              <h2>
                Your School's Information <span>Deserves Protection.</span>
              </h2>
              <p>
                smartschool uses authenticated accounts and role-scoped access to support
                responsible handling of school information. Access is based on permissions assigned
                within the system.
              </p>
              <a className="ss-security-link" href="#contact">
                Ask us about your school's setup <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <div className="ss-security-list">
              <SecurityItem
                icon={LockKeyhole}
                title="Secure authentication"
                description="Sign-in is handled through the existing authentication service."
              />
              <SecurityItem
                icon={ShieldCheck}
                title="Role-based access"
                description="Permissions help limit access to assigned school workflows."
              />
              <SecurityItem
                icon={FileText}
                title="Protected school records"
                description="School records are managed through the platform's access controls."
              />
              <SecurityItem
                icon={Users}
                title="Controlled user permissions"
                description="Available actions depend on each user's assigned role."
              />
            </div>
          </div>
        </section>

        <section className="ss-cta">
          <div className="ss-container ss-cta-inner">
            <div>
              <span className="ss-cta-label">
                <Sparkles size={14} aria-hidden="true" /> READY WHEN YOUR SCHOOL IS
              </span>
              <h2>Ready to Transform the Way Your School Operates?</h2>
              <p>
                Discover how smartschool can simplify administration, improve visibility and connect
                your entire school community.
              </p>
            </div>
            <div className="ss-cta-actions">
              <a className="ss-button ss-button-orange" href="#contact">
                Book a Demo <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="ss-button ss-button-light-outline" href="#contact">
                Contact SHANSCOTT <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="ss-cta-decoration" aria-hidden="true">
            S
          </div>
        </section>

        <section id="faq" className="ss-section ss-faq">
          <div className="ss-container ss-faq-layout">
            <div className="ss-faq-copy">
              <SectionLabel>FREQUENTLY ASKED QUESTIONS</SectionLabel>
              <h2>
                Answers to help you <span>choose with confidence.</span>
              </h2>
              <p>
                Learn more about smartschool, its school management capabilities and how to get
                started.
              </p>
              <a className="ss-faq-contact-link" href="#contact">
                Still have a question? Talk to us <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <div className="ss-faq-list">
              {faqs.map((faq, index) => (
                <details className="ss-faq-item" key={faq.question} open={index === 0}>
                  <summary>
                    <span>{faq.question}</span>
                    <span className="ss-faq-toggle" aria-hidden="true">
                      <ChevronDown size={18} />
                    </span>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="ss-section ss-contact">
          <div className="ss-container ss-contact-layout">
            <div className="ss-contact-copy">
              <SectionLabel>LET'S TALK ABOUT YOUR SCHOOL</SectionLabel>
              <h2>
                Start a conversation <span>with our team.</span>
              </h2>
              <p>
                Tell us what your school needs. Your message will open in WhatsApp so you can review
                and send it directly to SHANSCOTT.
              </p>
              <div className="ss-contact-details">
                <a href={`tel:+${whatsappNumber}`}>
                  <span>
                    <Phone size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <small>CALL OUR TEAM</small>
                    <strong>+254 718 757 621</strong>
                  </div>
                </a>
                <a href="tel:+254116113375">
                  <span>
                    <Phone size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <small>ALTERNATE NUMBER</small>
                    <strong>+254 116 113 375</strong>
                  </div>
                </a>
                <a href="https://shanscottech.website" target="_blank" rel="noreferrer">
                  <span>
                    <MonitorSmartphone size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <small>SHANSCOTT TECHNOLOGIES</small>
                    <strong>shanscottech.website</strong>
                  </div>
                </a>
              </div>
            </div>
            <form className="ss-contact-form" onSubmit={handleInquiry}>
              <div className="ss-form-heading">
                <div>
                  <span>CONTACT SHANSCOTT</span>
                  <h3>How can we help?</h3>
                </div>
                <span className="ss-form-icon">
                  <Send size={19} aria-hidden="true" />
                </span>
              </div>
              <div className="ss-form-grid">
                <label>
                  Name
                  <input name="name" autoComplete="name" placeholder="Your name" required />
                </label>
                <label>
                  School name
                  <input
                    name="school"
                    autoComplete="organization"
                    placeholder="Your school"
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@school.org"
                    required
                  />
                </label>
                <label>
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+254 ..."
                    required
                  />
                </label>
                <label className="ss-form-message">
                  Message
                  <textarea
                    name="message"
                    rows={4}
                    placeholder="Tell us what your school is looking for..."
                    required
                  />
                </label>
              </div>
              <button className="ss-button ss-button-navy ss-form-submit" type="submit">
                Continue to WhatsApp <ArrowRight size={16} aria-hidden="true" />
              </button>
              <p className="ss-form-note">
                <MessageCircle size={14} aria-hidden="true" /> This form does not store or send
                information on this website. It opens a prefilled WhatsApp message for you to review
                and send.
              </p>
            </form>
          </div>
        </section>
      </main>

      <footer className="ss-footer">
        <div className="ss-container ss-footer-grid">
          <div className="ss-footer-brand">
            <Link to="/" className="ss-brand ss-brand-footer" aria-label="smartschool home">
              <span className="ss-brand-mark">
                <GraduationCap aria-hidden="true" />
              </span>
              <span className="ss-brand-type">
                <strong>smartschool</strong>
                <small>by SHANSCOTT TECHNOLOGIES</small>
              </span>
            </Link>
            <p>Smart school management for modern schools.</p>
            <a
              className="ss-footer-image-link"
              href="https://shanscottech.website"
              target="_blank"
              rel="noreferrer"
              aria-label="Visit SHANSCOTT TECHNOLOGIES"
            >
              <img
                src="/landing/shanscott-footer.jpe"
                alt="SHANSCOTT - Built on values, driven by purpose"
              />
            </a>
          </div>
          <FooterLinks
            title="Quick Links"
            links={[
              ["Home", "#home"],
              ["Features", "#features"],
              ["Modules", "#modules"],
              ["Pricing", "#pricing"],
              ["About", "#about"],
              ["FAQ", "#faq"],
              ["Contact", "#contact"],
            ]}
          />
          <FooterLinks
            title="Platform"
            links={modules.slice(1, 10).map((module) => [module.title, "#modules"])}
          />
          <div className="ss-footer-links">
            <h3>Support</h3>
            <a href="#contact">Contact Support</a>
            <a
              href={`${whatsappLink}?text=${encodeURIComponent("Hello SHANSCOTT Support, I need help with smartschool.")}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={13} aria-hidden="true" />
              WhatsApp Support
            </a>
            <button type="button" onClick={() => setHelpOpen(true)}>
              Help Center
            </button>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(true);
                setAssistantOpen(true);
              }}
            >
              AI Assistant
            </button>
            <Link to="/auth">Login</Link>
            <div className="ss-footer-phone-list" aria-label="Phone numbers">
              <a href="tel:+254718757621">
                <Phone size={13} aria-hidden="true" />
                +254 718 757 621
              </a>
              <a href="tel:+254116113375">
                <Phone size={13} aria-hidden="true" />
                +254 116 113 375
              </a>
            </div>
          </div>
        </div>
        <div className="ss-container ss-footer-bottom">
          <span>© 2026 SHANSCOTT TECHNOLOGIES. All rights reserved.</span>
          <span>Smart school management for modern schools.</span>
        </div>
      </footer>

      <button
        type="button"
        className="ss-help-button"
        aria-label="Open help center"
        onClick={() => setHelpOpen(true)}
      >
        <MessageCircle size={21} aria-hidden="true" />
        <span>Need help?</span>
      </button>
      {helpOpen && (
        <aside className="ss-help-panel" aria-label="SHANSCOTT help center">
          <div className="ss-help-header">
            <div>
              <span className="ss-help-avatar">
                <MessageCircle size={17} />
              </span>
              <div>
                <strong>SHANSCOTT Help</strong>
                <small>smartschool support</small>
              </div>
            </div>
            <button type="button" aria-label="Close help center" onClick={() => setHelpOpen(false)}>
              <X size={19} />
            </button>
          </div>
          <div className="ss-help-links">
            <a
              href={`${whatsappLink}?text=${encodeURIComponent("Hello SHANSCOTT Support, I need help with smartschool.")}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={17} />
              Message us on WhatsApp <ArrowRight size={15} />
            </a>
            <a href="tel:+254718757621">
              <Phone size={17} />
              Call +254 718 757 621 <ArrowRight size={15} />
            </a>
          </div>
          <div className="ss-assistant">
            <button
              type="button"
              className="ss-assistant-toggle"
              aria-expanded={assistantOpen}
              onClick={() => setAssistantOpen((open) => !open)}
            >
              <span>
                <Sparkles size={16} /> smartschool Assistant
              </span>
              <ChevronDown size={17} className={assistantOpen ? "is-open" : ""} />
            </button>
            {assistantOpen && (
              <div className="ss-assistant-content">
                <div className="ss-chat-messages" aria-live="polite">
                  {conversation.map((message) => (
                    <p key={message.id} className={`ss-chat-message ${message.role}`}>
                      {message.text}
                    </p>
                  ))}
                  {isTyping && <p className="ss-chat-message assistant">Thinking…</p>}
                </div>
                <div className="ss-quick-questions">
                  {quickQuestions.slice(0, 3).map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void submitAssistantQuestion(question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
                <form
                  className="ss-chat-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submitAssistantQuestion(assistantInput);
                  }}
                >
                  <input
                    aria-label="Ask the smartschool assistant"
                    value={assistantInput}
                    onChange={(event) => setAssistantInput(event.target.value)}
                    placeholder="Ask a question..."
                  />
                  <button
                    type="submit"
                    aria-label="Send question"
                    disabled={isTyping || !assistantInput.trim()}
                  >
                    <Send size={16} />
                  </button>
                </form>
                <p className="ss-assistant-note">
                  For account-specific help, contact SHANSCOTT support.
                </p>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="ss-dashboard-wrap" aria-label="Illustrative smartschool dashboard preview">
      <div className="ss-dashboard-window">
        <div className="ss-dashboard-topbar">
          <div className="ss-window-controls">
            <i />
            <i />
            <i />
          </div>
          <span>
            SMARTSCHOOL <b>/</b> OVERVIEW
          </span>
          <span className="ss-preview-badge">SAMPLE PREVIEW</span>
        </div>
        <div className="ss-dashboard-body">
          <aside className="ss-dashboard-sidebar">
            <div className="ss-sidebar-brand">
              <span>
                <GraduationCap size={17} />
              </span>
              <strong>smartschool</strong>
            </div>
            {[
              ["Overview", LayoutDashboard],
              ["Learners", Users],
              ["Attendance", ClipboardCheck],
              ["Assessments", BookOpen],
              ["Fees & Finance", Wallet],
              ["Reports", BarChart3],
            ].map(([label, Icon], index) => (
              <div
                className={`ss-sidebar-item${index === 0 ? " active" : ""}`}
                key={label as string}
              >
                <Icon size={13} />
                <span>{label as string}</span>
              </div>
            ))}
            <div className="ss-sidebar-bottom">
              <span className="ss-sidebar-avatar">A</span>
              <span>School Admin</span>
            </div>
          </aside>
          <div className="ss-dashboard-content">
            <div className="ss-dashboard-heading">
              <div>
                <small>MONDAY, 12 MAY · SAMPLE DATA</small>
                <h3>School overview</h3>
                <p>Everything happening across your school.</p>
              </div>
              <span className="ss-dashboard-period">
                Term 2 <ChevronDown size={12} />
              </span>
            </div>
            <div className="ss-dashboard-stats">
              {[
                ["Total learners", "2,450", Users, "ss-stat-blue"],
                ["Teachers", "120", GraduationCap, "ss-stat-orange"],
                ["Today's attendance", "92%", ClipboardCheck, "ss-stat-green"],
                ["Fees collected", "KSh 1.8M", Wallet, "ss-stat-purple"],
              ].map(([label, value, Icon, style]) => (
                <div className="ss-dashboard-stat" key={label as string}>
                  <span className={`ss-stat-icon ${style as string}`}>
                    <Icon size={14} />
                  </span>
                  <small>{label as string}</small>
                  <strong>{value as string}</strong>
                  <i>Illustrative</i>
                </div>
              ))}
            </div>
            <div className="ss-dashboard-lower">
              <div className="ss-chart-card">
                <div className="ss-chart-title">
                  <div>
                    <strong>Attendance overview</strong>
                    <small>Weekly snapshot · sample</small>
                  </div>
                  <span>
                    Week <ChevronDown size={11} />
                  </span>
                </div>
                <div className="ss-chart">
                  <div className="ss-chart-y">
                    <span>100%</span>
                    <span>75%</span>
                    <span>50%</span>
                    <span>25%</span>
                  </div>
                  <svg
                    viewBox="0 0 300 105"
                    role="img"
                    aria-label="Illustrative weekly attendance chart"
                  >
                    <path
                      className="ss-chart-line"
                      d="M8 80 C34 80 56 40 90 44 C126 48 132 68 160 45 C188 22 208 50 230 28 C252 8 268 26 292 15"
                      fill="none"
                      stroke="#f47a24"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      className="ss-chart-fill"
                      d="M8 80 C34 80 56 40 90 44 C126 48 132 68 160 45 C188 22 208 50 230 28 C252 8 268 26 292 15 L292 105 L8 105Z"
                      fill="url(#chartFill)"
                    />
                    <defs>
                      <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="#f47a24" stopOpacity=".17" />
                        <stop offset="1" stopColor="#f47a24" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[
                      [8, 80],
                      [90, 44],
                      [160, 45],
                      [230, 28],
                      [292, 15],
                    ].map(([cx, cy]) => (
                      <circle
                        className="ss-chart-point"
                        key={cx}
                        cx={cx}
                        cy={cy}
                        r="3.5"
                        fill="#fff"
                        stroke="#f47a24"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                </div>
                <div className="ss-chart-x">
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                </div>
              </div>
              <div className="ss-activity-card">
                <div className="ss-activity-heading">
                  <strong>Recent activity</strong>
                  <span>Sample</span>
                </div>
                {[
                  "New learner admitted",
                  "Assessment period set",
                  "Fee payment recorded",
                  "Attendance register updated",
                ].map((activity, index) => (
                  <div className="ss-activity-row" key={activity}>
                    <span className={`ss-activity-dot dot-${index}`}>
                      <Check size={10} />
                    </span>
                    <span>
                      {activity}
                      <small>{index + 1}h ago</small>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="ss-performance">
              <div>
                <strong>Academic performance</strong>
                <small>Learning progress · illustrative data</small>
              </div>
              <div className="ss-performance-bars">
                {[45, 70, 57, 82, 64, 92, 75, 88, 65, 96, 79, 87].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <span className="ss-performance-labels">
                <span>Term 1</span>
                <span>Term 2</span>
                <span>Term 3</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="ss-dashboard-note">
        <span>
          <Check size={13} />
        </span>{" "}
        One view for everyday school operations
      </div>
    </div>
  );
}

function SectionLabel({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`ss-section-label${light ? " is-light" : ""}`}>
      <span />
      {children}
    </p>
  );
}

function SectionHeading({
  label,
  title,
  description,
  align = "center",
  light = false,
}: {
  label: string;
  title: ReactNode;
  description: string;
  align?: "left" | "center";
  light?: boolean;
}) {
  return (
    <div
      className={`ss-section-heading ${align === "left" ? "align-left" : "align-center"}${light ? " is-light" : ""}`}
    >
      <SectionLabel light={light}>{label}</SectionLabel>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function SecurityItem({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof LockKeyhole;
  title: string;
  description: string;
}) {
  return (
    <article className="ss-security-item">
      <span>
        <Icon size={19} aria-hidden="true" />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <Check size={16} className="ss-security-check" aria-hidden="true" />
    </article>
  );
}

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: readonly (readonly [string, string])[];
}) {
  return (
    <div className="ss-footer-links">
      <h3>{title}</h3>
      {links.map(([label, href]) => (
        <a href={href} key={label}>
          {label}
        </a>
      ))}
    </div>
  );
}
