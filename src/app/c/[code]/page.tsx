import { Suspense } from "react";
import { Frame } from "@/components/screen";
import { PublicCertificate } from "./public-certificate";

export default function PublicCertificatePage() {
  return (
    <Suspense fallback={<Frame />}>
      <PublicCertificate />
    </Suspense>
  );
}
