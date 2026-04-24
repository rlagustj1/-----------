"use client";

import React, { useState } from "react";
import { useAppContent } from "@/components/provider/AppContext";
import SubscriptionModal from "@/components/SubscriptionModal";

export default function GlobalStyleProvider({ children }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      {children}

      {isModalOpen && (
        <SubscriptionModal onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
}
