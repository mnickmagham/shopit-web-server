"use client";

import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Route from "@/components/Route";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Ticket,
  handleListTickets,
} from "./tools/handleTicketRequests";
import { TicketList } from "./components/TicketList";
import { TicketThread } from "./components/TicketThread";
import { NewTicketForm } from "./components/NewTicketForm";

// /tickets — the user-side support surface. Signed-out visitors get the
// profile page instead (the session cookie is the only identity here);
// signed-in users see their threads, can open new tickets, and can reply.
// State is three views over one fetch: list (default), thread, new-form.
type View = { kind: "list" } | { kind: "thread"; id: string } | { kind: "new" };

export default function Tickets() {
  const token = useSelector((state: { user: { token: string | null } }) => state.user.token);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<View>({ kind: "list" });

  useEffect(() => {
    (async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      const res = await handleListTickets(token);
      if ("error" in res) {
        setError(res.error);
      } else {
        setTickets(res.tickets);
      }
      setLoading(false);
    })();
  }, [token]);

  if (!token) {
    return (
      <div className="bg-[#f1f1f1] min-h-screen">
        <Navbar />
        <Route />
        <div
          className="flex flex-col items-center gap-4 max-w-[600px] mx-auto p-10 text-black mb-20"
          dir="rtl"
        >
          <div className="text-xl font-bold">برای دیدن تیکت‌ها وارد شوید</div>
          <div className="text-sm text-[#555]">
            پس از ورود، تیکت‌های خود را می‌بینید و می‌توانید تیکت جدید بسازید.
          </div>
          <a
            href="/profile"
            className="h-11 px-8 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors flex items-center"
          >
            ورود / ثبت‌نام
          </a>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-[#fff] text-black">
      <Navbar />
      <Route />
      <div
        className="flex flex-col gap-8 p-4 w-full sm:w-4/5 mx-auto sm:mt-14 mt-4 mb-20"
        dir="rtl"
      >
        {loading ? (
          <div className="text-[#555] p-8 text-center">در حال بارگذاری...</div>
        ) : error ? (
          <div className="text-center text-2xl font-bold">{error}</div>
        ) : view.kind === "list" ? (
          <TicketList
            tickets={tickets}
            onSelect={(id) => setView({ kind: "thread", id })}
            onNew={() => setView({ kind: "new" })}
          />
        ) : view.kind === "new" ? (
          <NewTicketForm
            token={token}
            onCancel={() => setView({ kind: "list" })}
            onCreated={(ticket) => {
              setTickets([ticket, ...tickets]);
              setView({ kind: "thread", id: ticket._id });
            }}
          />
        ) : (
          <TicketThread
            token={token}
            ticketId={view.id}
            onBack={() => {
              // Re-fetch the list on the way back so badges and ordering
              // reflect anything the thread changed.
              (async () => {
                if (!token) return;
                const res = await handleListTickets(token);
                if (!("error" in res)) setTickets(res.tickets);
              })();
              setView({ kind: "list" });
            }}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}