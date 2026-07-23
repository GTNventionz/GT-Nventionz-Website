import type { ReactNode } from "react";

interface EditorialPageProps {
  eyebrow?: string;
  title: string;
  introduction?: string;
  children?: ReactNode;
}

export function EditorialPage({
  eyebrow,
  title,
  introduction,
  children,
}: EditorialPageProps) {
  return (
    <article className="relative mx-auto max-w-[90rem] px-5 py-20 md:px-8 md:py-28">
      <header className="max-w-4xl">
        {eyebrow ? (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-6 text-5xl font-medium leading-[0.96] sm:text-6xl lg:text-8xl">
          {title}
        </h1>
        {introduction ? (
          <p className="mt-8 max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
            {introduction}
          </p>
        ) : null}
      </header>
      {children ? <div className="mt-20 grid gap-8">{children}</div> : null}
    </article>
  );
}

export function EditorialSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-border py-10 md:grid-cols-[minmax(14rem,0.7fr)_1.6fr]">
      <h2 className="text-2xl font-medium">{title}</h2>
      <div className="max-w-3xl space-y-5 text-base leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
