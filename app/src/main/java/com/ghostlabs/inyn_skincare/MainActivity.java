package com.ghostlabs.inyn_skincare;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.card.MaterialCardView;
import com.google.android.material.chip.Chip;
import com.google.android.material.chip.ChipGroup;
import com.google.android.material.imageview.ShapeableImageView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * MainActivity: Modern UI implementation for Skin Analysis and Product Compatibility.
 */
public class MainActivity extends AppCompatActivity {

    // UI Components
    private ShapeableImageView ivFacePreview, ivProductFront, ivProductBack;
    private MaterialButton btnCaptureFace, btnPickFace, btnCaptureFront, btnPickFront, btnCaptureBack, btnPickBack;
    private MaterialButton btnAnalyzeSkin, btnCheckCompatibility;
    private MaterialCardView resultsCard;
    private TextView tvCondition, tvConfidence, tvSeverity, tvDescription;
    private TextView tvCauses, tvRecommendations, tvPrevention, tvTreatments;
    private TextView tvResearchSummary;
    private LinearLayout layoutPubmedArticles;
    private ChipGroup chipGroupIngredients;
    private ProgressBar progressBar;

    private Uri faceUri, productFrontUri, productBackUri;
    private File faceFile, productFrontFile, productBackFile;
    private RecommendationAdapter adapter;

    // --- Permission Launcher ---
    private final ActivityResultLauncher<String[]> requestPermissionLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestMultiplePermissions(), result -> {
                boolean allGranted = true;
                for (Boolean granted : result.values()) {
                    if (!granted) { allGranted = false; break; }
                }
                if (!allGranted) {
                    Toast.makeText(this, "Permissions required for camera and gallery", Toast.LENGTH_SHORT).show();
                }
            });

    // --- Image Launchers ---
    private final ActivityResultLauncher<Intent> faceCaptureLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK) displayImage(faceUri, ivFacePreview);
    });
    private final ActivityResultLauncher<Intent> facePickLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK && result.getData() != null) {
            faceUri = result.getData().getData();
            displayImage(faceUri, ivFacePreview);
        }
    });

    private final ActivityResultLauncher<Intent> frontCaptureLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK) displayImage(productFrontUri, ivProductFront);
    });
    private final ActivityResultLauncher<Intent> frontPickLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK && result.getData() != null) {
            productFrontUri = result.getData().getData();
            displayImage(productFrontUri, ivProductFront);
        }
    });

    private final ActivityResultLauncher<Intent> backCaptureLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK) displayImage(productBackUri, ivProductBack);
    });
    private final ActivityResultLauncher<Intent> backPickLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
        if (result.getResultCode() == RESULT_OK && result.getData() != null) {
            productBackUri = result.getData().getData();
            displayImage(productBackUri, ivProductBack);
        }
    });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        initializeUI();
        setupListeners();
        requestInitialPermissions();
    }

    private void initializeUI() {
        ivFacePreview = findViewById(R.id.ivFacePreview);
        ivProductFront = findViewById(R.id.ivProductFront);
        ivProductBack = findViewById(R.id.ivProductBack);

        btnCaptureFace = findViewById(R.id.btnCaptureFace);
        btnPickFace = findViewById(R.id.btnPickFace);
        btnCaptureFront = findViewById(R.id.btnCaptureFront);
        btnPickFront = findViewById(R.id.btnPickFront);
        btnCaptureBack = findViewById(R.id.btnCaptureBack);
        btnPickBack = findViewById(R.id.btnPickBack);

        btnAnalyzeSkin = findViewById(R.id.btnAnalyzeSkin);
        btnCheckCompatibility = findViewById(R.id.btnCheckCompatibility);

        resultsCard = findViewById(R.id.resultsCard);
        tvCondition = findViewById(R.id.tvCondition);
        tvConfidence = findViewById(R.id.tvConfidence);
        tvSeverity = findViewById(R.id.tvSeverity);
        tvDescription = findViewById(R.id.tvDescription);
        
        tvCauses = findViewById(R.id.tvCauses);
        tvRecommendations = findViewById(R.id.tvRecommendations);
        tvPrevention = findViewById(R.id.tvPrevention);
        tvTreatments = findViewById(R.id.tvTreatments);
        
        tvResearchSummary = findViewById(R.id.tvResearchSummary);
        layoutPubmedArticles = findViewById(R.id.layoutPubmedArticles);
        chipGroupIngredients = findViewById(R.id.chipGroupIngredients);
        progressBar = findViewById(R.id.progressBar);
    }

    private void setupListeners() {
        btnCaptureFace.setOnClickListener(v -> openCamera(0));
        btnPickFace.setOnClickListener(v -> openGallery(0));
        btnCaptureFront.setOnClickListener(v -> openCamera(1));
        btnPickFront.setOnClickListener(v -> openGallery(1));
        btnCaptureBack.setOnClickListener(v -> openCamera(2));
        btnPickBack.setOnClickListener(v -> openGallery(2));

        btnAnalyzeSkin.setOnClickListener(v -> uploadImages(false));
        btnCheckCompatibility.setOnClickListener(v -> uploadImages(true));
    }

    private void requestInitialPermissions() {
        String[] permissions = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ?
                new String[]{Manifest.permission.CAMERA, Manifest.permission.READ_MEDIA_IMAGES} :
                new String[]{Manifest.permission.CAMERA, Manifest.permission.READ_EXTERNAL_STORAGE};
        requestPermissionLauncher.launch(permissions);
    }

    private void openGallery(int type) {
        Intent intent = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
        if (type == 0) facePickLauncher.launch(intent);
        else if (type == 1) frontPickLauncher.launch(intent);
        else backPickLauncher.launch(intent);
    }

    private void openCamera(int type) {
        try {
            File f = createImageFile();
            Uri u = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", f);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, u);

            if (type == 0) { faceFile = f; faceUri = u; faceCaptureLauncher.launch(intent); }
            else if (type == 1) { productFrontFile = f; productFrontUri = u; frontCaptureLauncher.launch(intent); }
            else { productBackFile = f; productBackUri = u; backCaptureLauncher.launch(intent); }
        } catch (IOException e) {
            Toast.makeText(this, "Error starting camera", Toast.LENGTH_SHORT).show();
        }
    }

    private File createImageFile() throws IOException {
        String ts = new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.getDefault()).format(new Date());
        return File.createTempFile("IMG_" + ts + "_", ".jpg", getExternalFilesDir(Environment.DIRECTORY_PICTURES));
    }

    private void displayImage(Uri uri, ShapeableImageView view) {
        if (uri != null) Glide.with(this).load(uri).into(view);
    }

    private void uploadImages(boolean includeProduct) {
        if (faceUri == null) {
            Toast.makeText(this, "Please capture/select face selfie", Toast.LENGTH_SHORT).show();
            return;
        }
        if (includeProduct && (productFrontUri == null || productBackUri == null)) {
            Toast.makeText(this, "Please capture/select both product photos", Toast.LENGTH_SHORT).show();
            return;
        }

        showLoading(true);

        MultipartBody.Part facePart = createPart("image", faceUri, faceFile);

        Call<SkinAnalysisResponse> call;
        if (includeProduct) {
            call = RetrofitClient.getApiService().predictWithProduct(
                facePart, 
                RequestBody.create("OCR_FROM_PHOTO", MediaType.parse("text/plain"))
            );
        } else {
            call = RetrofitClient.getApiService().analyzeSkin(facePart);
        }

        call.enqueue(new Callback<SkinAnalysisResponse>() {
            @Override
            public void onResponse(@NonNull Call<SkinAnalysisResponse> call, @NonNull Response<SkinAnalysisResponse> response) {
                showLoading(false);
                if (response.isSuccessful() && response.body() != null) {
                    if (response.body().isSuccess()) {
                        updateUIWithResults(response.body());
                    } else {
                        String msg = response.body().getData() != null ? response.body().getData().getMessage() : "Analysis failed";
                        Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(MainActivity.this, "Analysis failed", Toast.LENGTH_SHORT).show();
                }
            }
            @Override
            public void onFailure(@NonNull Call<SkinAnalysisResponse> call, @NonNull Throwable t) {
                showLoading(false);
                Toast.makeText(MainActivity.this, "Network error", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private MultipartBody.Part createPart(String key, Uri uri, File file) {
        File f = (file != null && file.exists()) ? file : getFileFromUri(uri);
        if (f == null) return null;
        RequestBody rb = RequestBody.create(f, MediaType.parse("image/*"));
        return MultipartBody.Part.createFormData(key, f.getName(), rb);
    }

    private void updateUIWithResults(SkinAnalysisResponse response) {
        resultsCard.setVisibility(View.VISIBLE);
        SkinAnalysisResponse.AnalysisData data = response.getData();
        
        tvCondition.setText(data.getCondition() != null ? data.getCondition() : "Unknown Condition");
        
        int confidencePercent = (int) (data.getConfidence() * 100);
        tvConfidence.setText(String.format(Locale.getDefault(), "%d%% Confidence", confidencePercent));
        
        DetailedAnalysis analysis = data.getAnalysis();
        if (analysis != null) {
            tvSeverity.setText(String.format("%s Severity", analysis.getSeverity()));
            tvDescription.setText(analysis.getDescription());
            
            tvCauses.setText(formatList(analysis.getCauses()));
            tvRecommendations.setText(formatList(analysis.getRecommendations()));
            tvPrevention.setText(formatList(analysis.getPrevention()));
            tvTreatments.setText(formatList(analysis.getTreatments()));
        }

        // Handle External Data
        ExternalData external = response.getExternal();
        if (external != null) {
            tvResearchSummary.setText(external.getResearchSummary());
            
            layoutPubmedArticles.removeAllViews();
            if (external.getPubmed() != null) {
                for (PubmedArticle article : external.getPubmed()) {
                    addArticleLink(article);
                }
            }
        }

        // Add ingredients as chips
        chipGroupIngredients.removeAllViews();
    }

    private String formatList(List<String> list) {
        if (list == null || list.isEmpty()) return "• Unknown";
        StringBuilder sb = new StringBuilder();
        for (String item : list) {
            sb.append("• ").append(item).append("\n");
        }
        return sb.toString().trim();
    }

    private void addArticleLink(PubmedArticle article) {
        TextView tv = new TextView(this);
        tv.setText(article.getTitle());
        tv.setTextColor(ContextCompat.getColor(this, R.color.primaryColor));
        tv.setPadding(0, 8, 0, 8);
        tv.setOnClickListener(v -> {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(article.getPubmedUrl()));
            startActivity(intent);
        });
        layoutPubmedArticles.addView(tv);
    }

    private void showLoading(boolean l) {
        progressBar.setVisibility(l ? View.VISIBLE : View.GONE);
        btnAnalyzeSkin.setEnabled(!l);
        btnCheckCompatibility.setEnabled(!l);
        if (l) resultsCard.setVisibility(View.GONE);
    }

    private File getFileFromUri(Uri uri) {
        try {
            File f = new File(getCacheDir(), "upload_" + System.currentTimeMillis() + ".jpg");
            InputStream is = getContentResolver().openInputStream(uri);
            OutputStream os = new FileOutputStream(f);
            byte[] b = new byte[1024]; int l;
            while ((l = is.read(b)) > 0) os.write(b, 0, l);
            os.close(); is.close();
            return f;
        } catch (Exception e) { return null; }
    }
}