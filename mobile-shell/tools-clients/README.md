# Mobile Tools clients

The iOS and Android binaries embed the unmodified client bundles returned by Paseo's plugin catalog. Each bundle has its upstream MIT license alongside it. Preserve the exact bytes, including line endings, when updating a client.

The native cache supplies missing clients during catalog negotiation. Only the connected host can list a plugin for that session. If its digest differs, the host sends its own version. Existing plugin approvals still apply. Pill Hub renders its own sheet and Shell Yeah supplies the Run tab, commands, and settings.

To refresh, copy the corresponding catalog entry's clientBundle without adding a newline. Verify its SHA-256 against clientBundleHash and refresh the license from the same checkout. Run the mobile cache tests and rebuild both binaries.
