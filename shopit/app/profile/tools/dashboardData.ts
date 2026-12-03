export type MockOrder = {
  id: string;
  date: string;
  status: "در حال پردازش" | "ارسال شده" | "تحویل شده" | "لغو شده";
  total: number;
  items: { title: string; quantity: number; price: number }[];
};

export const mockOrders: MockOrder[] = [
  {
    id: "SH-1042",
    date: "1405/09/12",
    status: "تحویل شده",
    total: 4_580_000,
    items: [
      { title: "ساعت هوشمند شیائومی", quantity: 1, price: 2_890_000 },
      { title: "پاوربانک ۱۰۰۰۰ میلی‌آمپر", quantity: 1, price: 690_000 },
      { title: "کابل شارپ Type-C", quantity: 2, price: 500_000 },
    ],
  },
  {
    id: "SH-1038",
    date: "1405/08/30",
    status: "ارسال شده",
    total: 1_720_000,
    items: [{ title: "هدفون بی‌سیم سونی", quantity: 1, price: 1_720_000 }],
  },
  {
    id: "SH-1019",
    date: "1405/07/14",
    status: "لغو شده",
    total: 350_000,
    items: [{ title: "کیف نور Ok", quantity: 1, price: 350_000 }],
  },
];

export const emptyAddressDraft = {
  fullName: "",
  phone: "",
  province: "",
  city: "",
  street: "",
  postalCode: "",
};

export const emptyAccountDraft = {
  name: "",
  lastName: "",
  email: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};