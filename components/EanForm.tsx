"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { scanTarget } from "@/lib/scan/target";

export function EanForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("ean") ?? "");
    const path = scanTarget(text, null);
    if (path) return router.push(path);
    const count = text.replace(/\D/g, "").length;
    setError(
      [8, 12, 13, 14].includes(count)
        ? "Diese Nummer stimmt nicht. Prüfe, ob eine Ziffer vertauscht ist."
        : "Die Nummer hat meist 13 Ziffern, auf kleinen Packungen 8.",
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-[23rem]">
      <label htmlFor="ean" className="block pb-1.5">
        Oder die Nummer unter dem Strichcode
      </label>
      <div className="flex rounded-full bg-white p-1 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-[#1457d9]">
        <input
          id="ean"
          name="ean"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          aria-invalid={error !== ""}
          aria-describedby="ean-error"
          onChange={() => setError("")}
          className="min-h-12 w-full min-w-0 bg-transparent pl-5 text-xl tabular-nums outline-none"
        />
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-full bg-ink px-5 font-semibold text-white"
        >
          Suchen
        </button>
      </div>
      <p id="ean-error" role="alert" className="min-h-6 pt-1 text-base font-semibold">
        {error}
      </p>
    </form>
  );
}
