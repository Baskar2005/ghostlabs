package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;

public class SkinAnalysisResponse {
    @SerializedName("success")
    private boolean success;

    @SerializedName("data")
    private AnalysisData data;

    @SerializedName("external")
    private ExternalData external;

    public boolean isSuccess() { return success; }
    public AnalysisData getData() { return data; }
    public ExternalData getExternal() { return external; }

    public static class AnalysisData {
        @SerializedName("condition")
        private String condition;

        @SerializedName("confidence")
        private double confidence;

        @SerializedName("analysis")
        private DetailedAnalysis analysis;

        @SerializedName("message")
        private String message;

        public String getCondition() { return condition; }
        public double getConfidence() { return confidence; }
        public DetailedAnalysis getAnalysis() { return analysis; }
        public String getMessage() { return message; }
    }
}