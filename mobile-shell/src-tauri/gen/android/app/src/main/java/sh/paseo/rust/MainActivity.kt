package sh.paseo.rust

import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
    private var browser: WebView? = null
    private var keyboardVisible = false

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val content = findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
            val safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() or
                WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
            val visible = insets.isVisible(WindowInsetsCompat.Type.ime())
            if (visible != keyboardVisible) {
                keyboardVisible = visible
                // Present the original sheet only after the WebView has its new size.
                view.postOnAnimation {
                    val update = if (keyboardVisible) {
                        "setAttribute('data-paseo-keyboard','android')"
                    } else {
                        "removeAttribute('data-paseo-keyboard')"
                    }
                    browser?.evaluateJavascript("document.documentElement?.$update", null)
                }
            }
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(content)
    }

    override fun onWebViewCreate(webView: WebView) {
        super.onWebViewCreate(webView)
        browser = webView
    }

    private fun notifyVisibility(active: Boolean) {
        browser?.evaluateJavascript("window.dispatchEvent(new CustomEvent('paseo-ios-active',{detail:$active}))", null)
    }

    override fun onResume() {
        super.onResume()
        notifyVisibility(true)
    }

    override fun onPause() {
        notifyVisibility(false)
        super.onPause()
    }

    override fun onDestroy() {
        browser = null
        super.onDestroy()
    }
}
