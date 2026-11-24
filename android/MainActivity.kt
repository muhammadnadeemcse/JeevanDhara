package org.vemana.jeevandhara

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

/**
 * JeevanDhara Android Client
 * Vemana Institute of Technology - CSE Capstone Project
 *
 * Connects directly to the central JeevanDhara REST server.
 * Handles:
 * 1. Real-time availability portal & donor registry
 * 2. Hardware back button history navigation
 * 3. Native phone dialer intent for emergency blood requests (tel: links)
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    // Change to your laptop's local IP (e.g., http://192.168.1.10:5000) when testing on a physical phone,
    // or use http://10.0.2.2:5000 when running on Android Studio Emulator!
    private val SERVER_URL = "http://10.0.2.2:5000"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.jeevanWebView)

        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT

        webView.webChromeClient = WebChromeClient()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false

                // Intercept phone calls and launch native Android Dialer
                if (url.startsWith("tel:")) {
                    val intent = Intent(Intent.ACTION_DIAL, Uri.parse(url))
                    startActivity(intent)
                    return true
                }

                // Intercept mailto links
                if (url.startsWith("mailto:")) {
                    val intent = Intent(Intent.ACTION_SENDTO, Uri.parse(url))
                    startActivity(intent)
                    return true
                }

                return false
            }

            override fun onReceivedError(view: WebView?, errorCode: Int, description: String?, failingUrl: String?) {
                Toast.makeText(this@MainActivity, "Connecting to JeevanDhara Server: $description", Toast.LENGTH_SHORT).show()
            }
        }

        // Load JeevanDhara Central Platform
        webView.loadUrl(SERVER_URL)
    }

    // Handle Android hardware back button
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
