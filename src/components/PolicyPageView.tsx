import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { POLICIES, type PolicyKey } from "@/data/policies";

export function PolicyPageView({ policyKey }: { policyKey: PolicyKey }) {
  const policy = POLICIES[policyKey];

  return (
    <div className="min-h-dvh bg-[#F8F9F6] text-[#192822] flex flex-col">
      <Header itemCount={0} />

      <main className="mx-auto w-full max-w-[680px] flex-1 px-4 pt-6 md:px-6 md:pt-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#29483F] transition-opacity hover:opacity-75"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Revision Packs</span>
        </Link>

        <article className="mt-5 rounded-[24px] bg-white p-6 shadow-[0_14px_38px_-18px_rgba(25,40,34,0.12)] ring-1 ring-[#192822]/[0.05] md:p-9">
          <h1 className="text-[24px] md:text-[28px] font-extrabold tracking-[-0.03em] text-[#192822]">
            {policy.title}
          </h1>

          <div className="mt-6 space-y-5">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-[14.5px] font-bold text-[#192822]">
                  {section.heading}
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#52655D]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
