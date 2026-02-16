"use client";

import { create } from "zustand";

const STORAGE_KEY = "concept_saved_sessions";

function readSessions() {
    if (typeof window === "undefined") return [];
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch { return []; }
}

function writeSessions(sessions) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

const useConceptStore = create((set, get) => ({
    // Current phase
    phase: "idle",
    setPhase: (phase) => set({ phase }),

    // Concept input
    conceptInput: "",
    setConceptInput: (v) => set({ conceptInput: v }),

    // Curation data (Phase 1)
    curation: null,
    setCuration: (data) => set({ curation: data, phase: "exploring" }),

    // Chat messages (Phase 2)
    messages: [],
    addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
    clearMessages: () => set({ messages: [] }),

    // Knowledge graph (Phase 3)
    graphData: null,
    setGraphData: (data) => set({ graphData: data }),

    // Feynman session (Phase 4)
    feynmanNode: null,
    setFeynmanNode: (node) => set({ feynmanNode: node }),
    feynmanResult: null,
    setFeynmanResult: (result) => set({ feynmanResult: result }),

    // Neural links (Phase 5)
    neuralLinks: null,
    setNeuralLinks: (links) => set({ neuralLinks: links }),

    // Active Resource Viewer
    activeResource: null,
    setActiveResource: (resource) => set({ activeResource: resource }),

    // Loading states
    isLoading: false,
    setIsLoading: (v) => set({ isLoading: v }),
    chatLoading: false,
    setChatLoading: (v) => set({ chatLoading: v }),

    // Trigger chat from other components
    pendingUserMessage: null,
    setPendingUserMessage: (msg) => set({ pendingUserMessage: msg }),

    // Trigger new concept from other components (e.g. clicking prerequisite)
    pendingConcept: null,
    setPendingConcept: (concept) => set({ pendingConcept: concept }),

    // Current session ID (if loaded from saved)
    currentSessionId: null,

    // ── Saved Sessions ──────────────────────────
    savedSessions: [],
    loadSavedSessions: () => set({ savedSessions: readSessions() }),

    saveSession: () => {
        const s = get();
        if (!s.curation) return;

        const sessionData = {
            id: s.currentSessionId || `session_${Date.now()}`,
            concept: s.curation.concept || s.conceptInput || "Untitled",
            definition: s.curation.definition || "",
            savedAt: new Date().toISOString(),
            messageCount: s.messages.length,
            hasGraph: !!s.graphData,
            // Full state snapshot
            state: {
                conceptInput: s.conceptInput,
                curation: s.curation,
                messages: s.messages,
                graphData: s.graphData,
                neuralLinks: s.neuralLinks,
            },
        };

        const sessions = readSessions();
        const existingIdx = sessions.findIndex((x) => x.id === sessionData.id);
        if (existingIdx >= 0) {
            sessions[existingIdx] = sessionData;
        } else {
            sessions.unshift(sessionData);
        }
        writeSessions(sessions);
        set({ savedSessions: sessions, currentSessionId: sessionData.id });
        return sessionData.id;
    },

    loadSession: (sessionId) => {
        const sessions = readSessions();
        const session = sessions.find((s) => s.id === sessionId);
        if (!session?.state) return false;

        set({
            phase: "exploring",
            conceptInput: session.state.conceptInput || "",
            curation: session.state.curation,
            messages: session.state.messages || [],
            graphData: session.state.graphData || null,
            neuralLinks: session.state.neuralLinks || null,
            feynmanNode: null,
            feynmanResult: null,
            currentSessionId: session.id,
        });
        return true;
    },

    deleteSession: (sessionId) => {
        const sessions = readSessions().filter((s) => s.id !== sessionId);
        writeSessions(sessions);
        set({ savedSessions: sessions });
    },

    // Reset session
    resetSession: () =>
        set({
            phase: "idle",
            conceptInput: "",
            curation: null,
            messages: [],
            graphData: null,
            feynmanNode: null,
            feynmanResult: null,
            neuralLinks: null,
            activeResource: null,
            currentSessionId: null,
        }),
}));

export default useConceptStore;
