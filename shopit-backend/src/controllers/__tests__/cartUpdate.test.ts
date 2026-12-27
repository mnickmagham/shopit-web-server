import { Request, Response } from "express";

const products: Array<{ _id: string }> = [];
const ProductFindById = jest.fn(async (_id: string) =>
  products.find((p) => p._id === _id) ?? null
);
jest.mock("../../models/Product", () => ({
  __esModule: true,
  default: class Product {
    _id: string;
    constructor(data: { _id: string }) {
      this._id = data._id;
    }
    static findById: (_id: string) => Promise<{ _id: string } | null> =
      ProductFindById;
  },
}));

const cartUsers: Array<{
  _id: string;
  cart: { productId: string; quantity: number }[];
  saveCalls: number;
}> = [];
const UserFindById = jest.fn(async (_id: string) => {
  const raw = cartUsers.find((u) => u._id === _id);
  if (!raw) return null;
  const u: {
    _id: string;
    cart: { productId: string; quantity: number }[];
    saveCalls: number;
    save: () => Promise<unknown>;
  } = {
    _id: raw._id,
    cart: [...raw.cart],
    saveCalls: raw.saveCalls,
    save: async () => {
      const found = cartUsers.find((x) => x._id === u._id);
      if (found) {
        found.cart = u.cart;
        found.saveCalls++;
      } else {
        cartUsers.push({ _id: u._id, cart: u.cart, saveCalls: u.saveCalls + 1 });
      }
      return u;
    },
  };
  return u as unknown as {
    _id: string;
    cart: { productId: string; quantity: number }[];
  } | null;
});
jest.mock("../../models/User", () => ({
  __esModule: true,
  default: class User {
    _id: string;
    cart: { productId: string; quantity: number }[];
    saveCalls = 0;
    constructor(data: {
      _id: string;
      cart?: { productId: string; quantity: number }[];
    }) {
      this._id = data._id;
      this.cart = data.cart ?? [];
    }
    static findById: (
      _id: string
    ) => Promise<{ _id: string; cart: { productId: string; quantity: number }[] } | null> = UserFindById;
    async save() {
      const found = cartUsers.find((x) => x._id === this._id);
      if (found) {
        found.cart = this.cart;
        found.saveCalls++;
      } else {
        cartUsers.push({ _id: this._id, cart: this.cart, saveCalls: 1 });
      }
      return this;
    }
  },
}));

jest.mock("../../middleware/auth", () => ({
  authUser: jest.fn((req: any, res: any) => {
    if (!req.auth) {
      res.status(401).json({ message: "Authentication required" });
      return null;
    }
    return req.auth;
  }),
}));

import { cartUpdate, newCart, MAX_QUANTITY } from "../cartUpdate";

function makeRes() {
  const json = jest.fn().mockReturnThis();
  const status = jest.fn().mockReturnValue({ json }) as unknown as {
    status: jest.Mock;
    json: jest.Mock;
  };
  return { status, json };
}

function makeReq(
  auth: { userId: string; email: string } | null,
  body: unknown,
  method = "POST"
) {
  return { auth, body, method } as unknown as Request;
}

const authPayload: { userId: string; email: string } = {
  userId: "u1",
  email: "a@b.c",
};

beforeEach(() => {
  products.length = 0;
  cartUsers.length = 0;
  jest.clearAllMocks();
  products.push({ _id: "p1" });
  cartUsers.push({
    _id: "u1",
    cart: [],
    saveCalls: 0,
  });
});

describe("cartUpdate", () => {
  it("adds a product to an empty cart", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "p1", quantity: 2 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Cart updated",
        cart: expect.arrayContaining([{ productId: "p1", quantity: 2 }]),
      })
    );
  });

  it("returns 404 for an unknown product", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "nope", quantity: 1 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("returns 401 when auth is missing", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(null, { productId: "p1", quantity: 1 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects negative quantity with 400", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "p1", quantity: -1 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
    const user = cartUsers[0];
    expect(user.cart).toEqual([]);
  });

  // The ceiling and integer checks guard the quantity stepper the cart page
  // now renders: the server must reject what the UI can no longer send.
  it("rejects missing productId with 400", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "", quantity: 1 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("rejects quantity above the ceiling with 400", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "p1", quantity: 100 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(cartUsers[0].cart).toEqual([]);
  });

  it("rejects non-integer quantity with 400", async () => {
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "p1", quantity: 1.5 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("updates an existing line's quantity in place", async () => {
    cartUsers[0].cart = [{ productId: "p1", quantity: 1 }];
    const res = makeRes();
    await cartUpdate(
      makeReq(authPayload, { productId: "p1", quantity: 3 }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    const payload = res.json.mock.calls[0][0];
    expect(payload.cart).toEqual([{ productId: "p1", quantity: 3 }]);
  });
});

describe("newCart", () => {
  it("rejects non-array cart with 400", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, { cart: "not-array" }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("rejects cart item with missing productId with 400", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, { cart: [{ productId: "", quantity: 1 }] }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("rejects cart item with negative quantity with 400", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, { cart: [{ productId: "p1", quantity: -2 }] }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("accepts valid cart items and replaces cart", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, { cart: [{ productId: "p1", quantity: 3 }] }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  // Login merge: the client concatenates the guest cart with the account cart
  // without deduplicating (SignInForm builds [...guest, ...account]), so the
  // same productId can arrive twice. The server is the authority — the stored
  // cart must never hold two lines for one product.
  it("merges duplicate productIds into one line with summed quantity", async () => {
    cartUsers[0].cart = [{ productId: "p1", quantity: 2 }];
    const res = makeRes();
    await newCart(
      makeReq(authPayload, {
        cart: [
          { productId: "p1", quantity: 2 },
          { productId: "p1", quantity: 2 },
        ],
      }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(cartUsers[0].cart).toEqual([{ productId: "p1", quantity: 4 }]);
    const payload = res.json.mock.calls[0][0];
    expect(payload.cart).toEqual([{ productId: "p1", quantity: 4 }]);
  });

  it("caps a merged line at MAX_QUANTITY instead of storing an illegal quantity", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, {
        cart: [
          { productId: "p1", quantity: 99 },
          { productId: "p1", quantity: 99 },
        ],
      }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(cartUsers[0].cart).toEqual([
      { productId: "p1", quantity: MAX_QUANTITY },
    ]);
  });

  it("drops a line whose quantity would be zero", async () => {
    const res = makeRes();
    await newCart(
      makeReq(authPayload, { cart: [{ productId: "p1", quantity: 0 }] }) as Request,
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(cartUsers[0].cart).toEqual([]);
  });
});
