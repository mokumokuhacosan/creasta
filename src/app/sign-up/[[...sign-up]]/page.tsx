import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-10">
      <Suspense fallback={<p>読み込んでいます...</p>}>
        <SignUp />
      </Suspense>
    </main>
  );
}