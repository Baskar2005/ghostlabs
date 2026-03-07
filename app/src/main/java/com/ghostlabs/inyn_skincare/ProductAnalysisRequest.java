package com.ghostlabs.inyn_skincare;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class ProductAnalysisRequest {
    @SerializedName("ingredients")
    private List<String> ingredients;

    @SerializedName("skinCondition")
    private String skinCondition;

    public ProductAnalysisRequest(List<String> ingredients, String skinCondition) {
        this.ingredients = ingredients;
        this.skinCondition = skinCondition;
    }

    public List<String> getIngredients() { return ingredients; }
    public String getSkinCondition() { return skinCondition; }
}