"use client";
import { useEffect } from "react";
import { StatusPage } from "@/components/layout/StatusPage";
import { useT } from "@/i18n";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <StatusPage
      code="Error · NaN"
      title={{ en: "Something diverged.", zh: "出现了发散。" }}
      body={{
        en: "This page hit an unexpected error. Your saved experiments are safe in your browser. Try again, or head back to the studio.",
        zh: "页面遇到了意外错误。已保存的实验仍安全地存放在浏览器中。请重试，或返回首页。",
      }}
      action={
        <button onClick={() => retry()} className="bg-gold px-5 py-2.5 text-[14px] font-medium text-bg hover:brightness-110">
          {t({ en: "Try again", zh: "重试" })}
        </button>
      }
    />
  );
}
