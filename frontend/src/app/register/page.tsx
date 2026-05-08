import Link from "next/link";
import { RetroPanel } from "@/components/retro";
import { PageShell } from "@/components/site/PageShell";
import { RegisterForm } from "./RegisterForm";

export const metadata = {
  title: "Registro — Synthblog",
};

export default function RegisterPage() {
  return (
    <PageShell title="Crear cuenta">
      <RetroPanel title="Datos">
        <RegisterForm />
      </RetroPanel>
      <p className="mt-2 text-[11px]">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="retro-link">
          Inicia sesión
        </Link>
        .
      </p>
    </PageShell>
  );
}
