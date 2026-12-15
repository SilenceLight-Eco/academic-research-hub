package com.silencelight.academichub;
import org.junit.Test;
import static org.junit.Assert.*;
public class AppPolicyTest {
    @Test public void appNavigationRequiresExactHostAndRepository(){
        assertTrue(AppPolicy.isAppUrl(AppPolicy.HOME));
        assertTrue(AppPolicy.isAppUrl(AppPolicy.ORIGIN+"/academic-research-hub/web/paper-pipeline-v2.html"));
        for(String u:new String[]{"https://silencelight-eco.github.io.evil.test/academic-research-hub/","http://silencelight-eco.github.io/academic-research-hub/","https://silencelight-eco.github.io/another-repo/","https://silencelight-eco.github.io/academic-research-hub/../other/","https://silencelight-eco.github.io/academic-research-hub/%2e%2e/other/","file:///etc/passwd","javascript:alert(1)","https://user@silencelight-eco.github.io/academic-research-hub/"})assertFalse(u,AppPolicy.isAppUrl(u));
    }
    @Test public void externalLinksCannotExecuteCode(){assertTrue(AppPolicy.isExternalUrl("https://doi.org/10.1234/test"));assertTrue(AppPolicy.isExternalUrl("mailto:reader@example.org"));assertFalse(AppPolicy.isExternalUrl("intent://evil"));assertFalse(AppPolicy.isExternalUrl("javascript:alert(1)"));}
    @Test public void filenamesAreBoundedAndDoNotContainPaths(){assertEquals("report.pdf",AppPolicy.filename("report.pdf"));assertFalse(AppPolicy.filename("../../x\n.pdf").contains("/"));assertTrue(AppPolicy.filename("x".repeat(200)).length()<=180);assertFalse(AppPolicy.filename("").isEmpty());}
}
