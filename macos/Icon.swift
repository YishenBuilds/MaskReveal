import AppKit
let dir=URL(fileURLWithPath:CommandLine.arguments.count>1 ? CommandLine.arguments[1] : "build/Studio.iconset")
try! FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
for s in [16,32,128,256,512] {
 for factor in 1...2 {
 let pixels=s*factor
 let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:pixels,pixelsHigh:pixels,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 let gc=NSGraphicsContext(bitmapImageRep:rep)!
 NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current=gc
 let ctx=gc.cgContext;ctx.scaleBy(x:Double(pixels)/1024,y:Double(pixels)/1024)
 let box=NSBezierPath(roundedRect:NSRect(x:56,y:56,width:912,height:912),xRadius:216,yRadius:216)
 NSGradient(starting:NSColor(calibratedWhite:0.27,alpha:1),ending:NSColor(calibratedWhite:0.05,alpha:1))!.draw(in:box,angle:-90)
 NSColor(calibratedWhite:0.3,alpha:1).setStroke();box.lineWidth=5;box.stroke()
 NSColor(calibratedRed:1,green:0.46,blue:0.31,alpha:1).setFill()
 for x in [162,352,542] {
 let x=CGFloat(x), p=NSBezierPath()
 p.move(to:NSPoint(x:x,y:304));p.line(to:NSPoint(x:x+194,y:720));p.line(to:NSPoint(x:x+330,y:720));p.line(to:NSPoint(x:x+136,y:304));p.close();p.fill()
 }
 NSGraphicsContext.restoreGraphicsState()
 let name="icon_\(s)x\(s)"+(factor==2 ? "@2x":"")+".png"
 try! rep.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent(name))
 }
}
