"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  name: z.string().min(2, "Vui lòng nhập họ tên"),
  phone: z.string().min(9, "Số điện thoại không hợp lệ"),
  email: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  address: z.string().optional(),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function ContactForm({ onSubmitted }: { onSubmitted: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    console.log("[contact-form]", values);
    onSubmitted();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
      <div>
        <Label htmlFor="contact-name">Họ tên *</Label>
        <Input id="contact-name" placeholder="Nguyễn Văn A" {...register("name")} />
        {errors.name ? <p className="mt-1 text-xs text-destructive">{errors.name.message}</p> : null}
      </div>
      <div>
        <Label htmlFor="contact-phone">Số điện thoại *</Label>
        <Input id="contact-phone" placeholder="09xxxxxxxx" {...register("phone")} />
        {errors.phone ? <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p> : null}
      </div>
      <div>
        <Label htmlFor="contact-email">Email</Label>
        <Input id="contact-email" placeholder="email@vidu.com" {...register("email")} />
      </div>
      <div>
        <Label htmlFor="contact-address">Địa chỉ</Label>
        <Input id="contact-address" placeholder="Địa chỉ của bạn" {...register("address")} />
      </div>
      <div>
        <Label htmlFor="contact-note">Ghi chú</Label>
        <Textarea id="contact-note" rows={3} {...register("note")} />
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full rounded-full">
        Gửi liên hệ
      </Button>
    </form>
  );
}
