#include <gtk/gtk.h>
#include <webkit2/webkit2.h>

int main(int argc, char **argv) {
    gtk_init(&argc, &argv);
    GtkWidget *window = gtk_window_new(GTK_WINDOW_TOPLEVEL);
    gtk_window_set_title(GTK_WINDOW(window), "Infinite Canvas");
    gtk_window_set_default_size(GTK_WINDOW(window), 1360, 820);
    GtkWidget *view = webkit_web_view_new();
    gtk_container_add(GTK_CONTAINER(window), view);
    g_signal_connect(window, "destroy", G_CALLBACK(gtk_main_quit), NULL);
    gchar *exe = g_file_read_link("/proc/self/exe", NULL);
    if (!exe) return 1;
    gchar *dir = g_path_get_dirname(exe);
    gchar *html = g_build_filename(dir, "index.html", NULL);
    gchar *uri = g_filename_to_uri(html, NULL, NULL);
    if (!uri || !g_file_test(html,G_FILE_TEST_IS_REGULAR)) return 2;
    webkit_web_view_load_uri(WEBKIT_WEB_VIEW(view), uri);
    g_free(exe); g_free(dir); g_free(html); g_free(uri);
    gtk_widget_show_all(window);
    gtk_main();
    return 0;
}
