export function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-6 px-6 pt-6 pb-[136px]">
      {children}
    </main>
  );
}

export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[390px] bg-carbon px-6 pt-4 pb-8">
      {children}
    </div>
  );
}
