import Cookies from "js-cookie";
import {  NextRequest, NextResponse } from "next/server";
import { isUsableToken } from "./lib/sellerSession";

export async function proxy(request){
 const url = request.nextUrl.clone();

 const {pathname} = url;
 
   const rawSellerToken = request.cookies.get("sellerToken")?.value;
   // An expired seller token counts as signed out, so the seller lands on login instead of a page full of failing API calls
   const sellerToken = isUsableToken(rawSellerToken) ? rawSellerToken : undefined;
   const dropStaleSellerToken = (response) => {
     if (rawSellerToken && !sellerToken) response.cookies.delete("sellerToken");
     return response;
   };
   const adminToken= request.cookies.get("adminToken")?.value;
   const verifyToken= request.cookies.get("verifyToken")?.value;

  if (pathname === "/seller-login") {
    if(sellerToken)
    {
    return NextResponse.redirect(new URL("/seller", request.url));
  }
  else{
 return dropStaleSellerToken(NextResponse.next());
  }
  }

   if (pathname === "/verify") {
    if(verifyToken)
    {
    return NextResponse.redirect(new URL("/", request.url));
  }
  else{
 return NextResponse.next();
  }
  }

   if (pathname === "/register") {
    if(!verifyToken)
    {
    return NextResponse.redirect(new URL("/verify", request.url));
  }
  
  else{
 return NextResponse.next();
  }
  }


 if(pathname.startsWith("/admin-login")){

    if(adminToken){
        return NextResponse.redirect(new URL("/admin",request.url))
    }
    else {
      return NextResponse.next();
    }
 }
if(pathname.startsWith("/admin")){
    if(!adminToken){
        return NextResponse.redirect(new URL("/admin-login",request.url))
    }
    else {
      return NextResponse.next();
    }
 }
 
 if(pathname.startsWith("/seller")){
    if(!sellerToken){
        return dropStaleSellerToken(NextResponse.redirect(new URL("/seller-login",request.url)))
    }
    else {
      return NextResponse.next();
    }
 }



    return NextResponse.next();

}


export const config={
  matcher:["/admin/:path*","/seller/:path*","/seller-login","/admin-login","/verify","/register/:path*"],
  
}

