import Foundation
import Vision
import ImageIO
import CoreGraphics
import UniformTypeIdentifiers
func stop(_ msg: String) -> Never { FileHandle.standardError.write(Data(msg.utf8)); exit(1) }
let a=CommandLine.arguments
guard a.count>=3,let src=CGImageSourceCreateWithURL(URL(fileURLWithPath:a[1]) as CFURL,nil),
let photo=CGImageSourceCreateThumbnailAtIndex(src,0,[kCGImageSourceCreateThumbnailFromImageAlways:true,kCGImageSourceCreateThumbnailWithTransform:true,kCGImageSourceThumbnailMaxPixelSize:3200] as CFDictionary) else {stop("无法读取照片，请选用 JPG、PNG、HEIC 或 WebP。")}
let w=CGFloat(photo.width),h=CGFloat(photo.height)
guard min(w,h)>100 else{stop("照片太小，请换一张清晰照片。")}
let request=VNDetectFaceLandmarksRequest()
try? VNImageRequestHandler(cgImage:photo).perform([request])
let faces=(request.results ?? []).sorted{$0.boundingBox.width > $1.boundingBox.width}
var points=[[CGFloat]]()
if let marks=faces.first?.landmarks{
 for feature in [marks.leftPupil ?? marks.leftEye,marks.rightPupil ?? marks.rightEye] {
  if let ps=feature?.pointsInImage(imageSize:CGSize(width:w,height:h)),!ps.isEmpty{
   let n=CGFloat(ps.count)
   points.append([ps.reduce(CGFloat(0)){$0+$1.x}/n,h-ps.reduce(CGFloat(0)){$0+$1.y}/n])
  }
 }
}
points.sort{$0[0]<$1[0]}
let center=points.count==2 ? (points[0][0]+points[1][0])/2 : w/2
let y=points.count==2 ? (points[0][1]+points[1][1])/2 : h*0.36
let generated=a.count>3
let cw=generated ? w : min(w,h*0.75),ch=generated ? h : cw/0.75
let x0=max(0,min(w-cw,center-cw/2)),y0=max(0,min(h-ch,y-ch*0.36))
let scaleX=1500/cw,scaleY=2000/ch
let adjusted=points.map{[($0[0]-x0)*scaleX,($0[1]-y0)*scaleY]}
var lips=[[CGFloat]]()
if let raw=faces.first?.landmarks?.outerLips?.pointsInImage(imageSize:CGSize(width:w,height:h)),adjusted.count==2{
 let dx=adjusted[1][0]-adjusted[0][0],dy=adjusted[1][1]-adjusted[0][1]
 let candidates=raw.map{[($0.x-x0)*scaleX,(h-$0.y-y0)*scaleY]}
 func coord(_ pt:[CGFloat])->CGFloat { pt[0]*dx+pt[1]*dy }
 let ordered=candidates.sorted{coord($0)<coord($1)}
 if let l=ordered.first,let r=ordered.last {lips=[l,r]}
}
let ctx=CGContext(data:nil,width:1500,height:2000,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpace(name:CGColorSpace.sRGB)!,bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.interpolationQuality = .high
ctx.draw(photo,in:CGRect(x:-x0*scaleX,y:-(h-ch-y0)*scaleY,width:w*scaleX,height:h*scaleY))
guard let img=ctx.makeImage(),let dest=CGImageDestinationCreateWithURL(URL(fileURLWithPath:a[2]) as CFURL,UTType.png.identifier as CFString,1,nil) else{stop("图片处理失败")}
CGImageDestinationAddImage(dest,img,nil)
guard CGImageDestinationFinalize(dest) else{stop("无法保存图片，请检查磁盘空间。")}
let data=try! JSONSerialization.data(withJSONObject:["points":adjusted,"count":faces.count,"lips":lips] as [String:Any])
print(String(decoding:data,as:UTF8.self))
