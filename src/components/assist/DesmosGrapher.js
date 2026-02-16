"use client";

import React, { useEffect, useRef } from "react";
import styled from "styled-components";

const Container = styled.div`
  height: 850px;
  background: #fff;
  border-radius: 20px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
`;

export default function DesmosGrapher() {
    const calculatorRef = useRef(null);
    const elementRef = useRef(null);

    useEffect(() => {
        // Check if script is already loaded
        if (window.Desmos && elementRef.current && !calculatorRef.current) {
            calculatorRef.current = window.Desmos.GraphingCalculator(elementRef.current);
            return;
        }

        // Load script dynamically
        const script = document.createElement("script");
        script.src = "https://www.desmos.com/api/v1.9/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0fda6";
        script.async = true;
        script.onload = () => {
            if (elementRef.current && window.Desmos) {
                calculatorRef.current = window.Desmos.GraphingCalculator(elementRef.current);
            }
        };
        document.body.appendChild(script);

        return () => {
            if (calculatorRef.current) {
                calculatorRef.current.destroy();
                calculatorRef.current = null;
            }
            // Ideally remove script but it's tricky with async loading
        };
    }, []);

    return (
        <Container ref={elementRef} />
    );
}
