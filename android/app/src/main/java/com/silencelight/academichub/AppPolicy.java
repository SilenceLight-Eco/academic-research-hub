package com.silencelight.academichub;

import java.net.URI;

final class AppPolicy {
    static final String ORIGIN = "https://silencelight-eco.github.io";
    static final String HOME = ORIGIN + "/academic-research-hub/web/workbench.html?app=android";
    static boolean isAppUrl(String value) {
        try {
            URI u = new URI(value);
            return "https".equalsIgnoreCase(u.getScheme()) && "silencelight-eco.github.io".equalsIgnoreCase(u.getHost())
                && (u.getPort() == -1 || u.getPort() == 443) && u.getUserInfo() == null
                && u.normalize().getPath().startsWith("/academic-research-hub/")
                && u.getPath().equals(u.normalize().getPath()) && !u.getRawPath().contains("%");
        } catch (Exception e) { return false; }
    }
    static boolean isExternalUrl(String value) {
        try {
            String s = new URI(value).getScheme();
            return "https".equalsIgnoreCase(s) || "http".equalsIgnoreCase(s) || "mailto".equalsIgnoreCase(s);
        } catch (Exception e) { return false; }
    }
    static String filename(String value) {
        String name = value == null ? "" : value.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (name.isEmpty() || name.equals(".") || name.equals("..")) return "学术工作台导出文件";
        return name.length() > 180 ? name.substring(name.length() - 180) : name;
    }
}
