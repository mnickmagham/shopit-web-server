import axios from "axios";

// input: token, subject, message
// output: { ticket } on success | { error: string }
// The jwt travels in the request body, matching the repo-wide convention
// (the session cookie never reaches the backend directly).
export const handleCreateTicket = async (
  token: string,
  subject: string,
  message: string
) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  if (subject.trim() === "" || message.trim() === "") {
    return { error: "لطفا همه فیلد ها را پر کنید" };
  }

  try {
    const res = await axios.post(`${baseUrl}/api/tickets/create`, {
      jwt: token,
      subject,
      message,
    });
    if (res.status === 201) {
      return res.data;
    }
    return { error: "Something went wrong" };
  } catch (error: any) {
    return { error: error.response?.data?.message || "خطا در برقراری ارتباط" };
  }
};