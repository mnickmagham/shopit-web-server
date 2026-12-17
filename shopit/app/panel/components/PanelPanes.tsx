import { mockStats, mockOrders } from "../tools/panelData";

// Tab panes for /panel. Sales shows sample data until the admin API lands;
// the other tabs are honest empty states — an invitation, not an apology.

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  new: { label: "جدید", className: "bg-[#fff4d6] text-[#9a6b00]" },
  shipped: { label: "ارسال شده", className: "bg-[#e3f2e8] text-[#1e7a45]" },
  done: { label: "تکمیل شده", className: "bg-[#e8e8ed] text-[#4a4a55]" },
  returned: { label: "مرجوعی", className: "bg-[#fde8e8] text-[#b42323]" },
};

function StatCard({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <div className="flex-1 min-w-[90px] bg-[#f7f7f8] rounded-md py-4 px-2 text-center">
      <div className="text-2xl font-bold text-[#222]">{value}</div>
      <div className="text-xs text-[#777] mt-1">{label}</div>
    </div>
  );
}

export function SalesPane() {
  return (
    <div className="flex flex-col gap-6">
      <section className="bg-white border border-[#d1d1d1] rounded-md p-5 sm:p-6">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-semibold text-[#222]">وضعیت سامانه</h2>
          <span className="text-xs text-[#999]">امروز</span>
        </div>
        <div className="flex gap-3 sm:gap-4">
          <StatCard value="۳" label="سفارش امروز" />
          <StatCard value="۱۲" label="در انتظار ارسال" />
          <StatCard value="۱٬۲۴۰٬۰۰۰" label="فروش امروز (تومان)" />
        </div>
      </section>

      <section className="bg-white border border-[#d1d1d1] rounded-md overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#eee]">
          <h2 className="font-semibold text-[#222]">آخرین سفارش‌ها</h2>
          <span className="text-xs text-[#999]">{mockOrders.length} مورد</span>
        </div>

        {/* Table on desktop, stacked cards on mobile — one list of data, two
            presentations, no duplicated content. */}
        <table className="hidden sm:table w-full text-sm">
          <thead>
            <tr className="text-right text-xs text-[#999] border-b border-[#eee]">
              <th className="font-normal px-6 py-3">شماره</th>
              <th className="font-normal px-6 py-3">مشتری</th>
              <th className="font-normal px-6 py-3">مبلغ</th>
              <th className="font-normal px-6 py-3">وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {mockOrders.map((order) => {
              const status = STATUS_STYLES[order.status];
              return (
                <tr
                  key={order.id}
                  className="border-b border-[#f3f3f3] last:border-0 hover:bg-[#fafafa]"
                >
                  <td className="px-6 py-3.5 text-[#777]">#{order.id}</td>
                  <td className="px-6 py-3.5 font-medium text-[#222]">
                    {order.customer}
                  </td>
                  <td className="px-6 py-3.5 font-semibold">{order.total}</td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <ul className="sm:hidden divide-y divide-[#f3f3f3]">
          {mockOrders.map((order) => {
            const status = STATUS_STYLES[order.status];
            return (
              <li key={order.id} className="px-5 py-3.5">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs text-[#999]">#{order.id}</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-[#222]">
                    {order.customer}
                  </span>
                  <span className="font-semibold text-sm">{order.total}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function EmptyPane({ title, text }: { title: string; text: string }) {
  return (
    <section className="bg-white border border-dashed border-[#c9c9c9] rounded-md py-14 px-6 text-center">
      <div className="font-semibold text-[#222] mb-2">{title}</div>
      <p className="text-sm text-[#777]">{text}</p>
    </section>
  );
}