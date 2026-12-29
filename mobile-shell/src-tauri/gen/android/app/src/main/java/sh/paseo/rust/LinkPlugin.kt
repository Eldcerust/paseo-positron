package sh.paseo.rust

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.text.TextUtils
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import com.google.android.material.bottomsheet.BottomSheetDialog

@InvokeArg
class LinkArgs {
    lateinit var url: String
    var menu: Boolean = false
}

@TauriPlugin
class LinkPlugin(private val activity: Activity) : Plugin(activity) {
    private var showing: BottomSheetDialog? = null

    private fun copy(url: String) {
        activity.getSystemService(ClipboardManager::class.java)
            .setPrimaryClip(ClipData.newPlainText("Link", url))
        if (Build.VERSION.SDK_INT < 33) Toast.makeText(activity, "Link copied", Toast.LENGTH_SHORT).show()
    }

    @Command
    fun link(invoke: Invoke) {
        val args = invoke.parseArgs(LinkArgs::class.java)
        val url = args.url
        val uri = Uri.parse(url)
        if (uri.scheme?.lowercase() !in listOf("http", "https") || uri.host.isNullOrBlank()) {
            invoke.reject("Unsupported URL")
            return
        }
        activity.runOnUiThread {
            try {
                if (args.menu) showMenu(url, uri) else copy(url)
                invoke.resolve()
            } catch (error: Exception) {
                invoke.reject(error.message)
            }
        }
    }

    private fun showMenu(url: String, uri: Uri) {
        if (showing?.isShowing == true) return
        val dialog = BottomSheetDialog(activity)
        val context = dialog.context
        fun dp(size: Int) = (size * context.resources.displayMetrics.density).toInt()
        val items = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, dp(12), 0, dp(24))
        }
        fun row(label: String, action: (() -> Unit)? = null) {
            val item = TextView(context).apply {
                text = label
                textSize = 16f
                gravity = Gravity.CENTER_VERTICAL
                minHeight = dp(56)
                setPadding(dp(22), dp(10), dp(22), dp(10))
                if (action == null) {
                    maxLines = 2
                    ellipsize = TextUtils.TruncateAt.END
                    setTypeface(typeface, android.graphics.Typeface.BOLD)
                } else {
                    setOnClickListener {
                        dialog.dismiss()
                        try { action() } catch (error: Exception) {
                            Toast.makeText(activity, "Link action failed", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }
            items.addView(item, -1, -2)
        }
        row(url)
        row("Open in default browser") {
            activity.startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        }
        row("Copy link") { copy(url) }
        dialog.setContentView(items)
        dialog.setOnDismissListener { showing = null }
        showing = dialog
        dialog.show()
    }
}
